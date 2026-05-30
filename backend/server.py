from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class BudgetProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str
    needs_percent: int
    wants_percent: int
    savings_percent: int
    is_custom: bool = False

class CustomCategory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    type: Literal["need", "want"]

class Income(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    amount: float
    month: int
    year: int
    date: str

class Expense(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    amount: float
    date: str
    type: Literal["need", "want"]
    month: int
    year: int

class MonthlyBudget(BaseModel):
    model_config = ConfigDict(extra="ignore")
    month: int
    year: int
    income: float = 0.0
    profile_name: str = "Standard"
    needs_percent: int = 50
    wants_percent: int = 30
    savings_percent: int = 20
    total_needs: float = 0.0
    total_wants: float = 0.0
    total_savings: float = 0.0
    actual_savings: float = 0.0

class SavingsGoal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    target_amount: float
    current_amount: float = 0.0
    deadline: Optional[str] = None
    created_at: str

# Create models
class IncomeCreate(BaseModel):
    name: str
    amount: float
    month: int
    year: int

class ExpenseCreate(BaseModel):
    name: str
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    amount: float
    type: Literal["need", "want"]
    month: int
    year: int

class CategoryCreate(BaseModel):
    name: str
    type: Literal["need", "want"]

class CustomProfileCreate(BaseModel):
    savings_percent: int  # 0-45

class SavingsGoalCreate(BaseModel):
    name: str
    target_amount: float
    current_amount: float = 0.0
    deadline: Optional[str] = None

class SavingsGoalUpdate(BaseModel):
    name: Optional[str] = None
    target_amount: Optional[float] = None
    current_amount: Optional[float] = None
    deadline: Optional[str] = None

class ActualSavingsUpdate(BaseModel):
    actual_savings: float

class ProfileChange(BaseModel):
    profile_name: str
    month: int
    year: int

# ==================== STARTUP ====================

@app.on_event("startup")
async def init_defaults():
    # Default profiles
    if await db.profiles.count_documents({}) == 0:
        await db.profiles.insert_many([
            {"name": "Standard", "needs_percent": 50, "wants_percent": 30, "savings_percent": 20, "is_custom": False},
            {"name": "Fêtard", "needs_percent": 50, "wants_percent": 40, "savings_percent": 10, "is_custom": False},
            {"name": "Rat", "needs_percent": 50, "wants_percent": 15, "savings_percent": 35, "is_custom": False},
            {"name": "Personnalisé", "needs_percent": 50, "wants_percent": 30, "savings_percent": 20, "is_custom": True},
        ])
    
    # Default categories
    if await db.categories.count_documents({}) == 0:
        await db.categories.insert_many([
            {"id": "loyer", "name": "Loyer", "type": "need"},
            {"id": "assurance", "name": "Assurance", "type": "need"},
            {"id": "courses", "name": "Courses", "type": "need"},
            {"id": "abonnements", "name": "Abonnements", "type": "need"},
        ])

# ==================== HELPERS ====================

async def recalculate_budget(month: int, year: int):
    """Recalculate budget totals based on incomes and expenses"""
    # Calculate total income
    incomes = await db.incomes.find({"month": month, "year": year}, {"_id": 0}).to_list(100)
    total_income = sum(i["amount"] for i in incomes)
    
    # Calculate expenses
    expenses = await db.expenses.find({"month": month, "year": year}, {"_id": 0}).to_list(1000)
    total_needs = sum(e["amount"] for e in expenses if e["type"] == "need")
    total_wants = sum(e["amount"] for e in expenses if e["type"] == "want")
    
    # Get existing budget or create new
    budget = await db.budgets.find_one({"month": month, "year": year}, {"_id": 0})
    if not budget:
        # Use Standard profile by default
        profile = await db.profiles.find_one({"name": "Standard"}, {"_id": 0})
        budget = {
            "month": month,
            "year": year,
            "profile_name": "Standard",
            "needs_percent": profile["needs_percent"],
            "wants_percent": profile["wants_percent"],
            "savings_percent": profile["savings_percent"],
            "actual_savings": 0.0,
        }
    
    # Get profile to determine target percentages
    profile = await db.profiles.find_one({"name": budget["profile_name"]}, {"_id": 0})
    needs_percent = profile["needs_percent"]
    wants_percent = profile["wants_percent"]
    savings_percent = profile["savings_percent"]
    
    # Adjust if needs exceed target
    if total_income > 0:
        actual_needs_percent = (total_needs / total_income) * 100
        if actual_needs_percent > needs_percent:
            overage = actual_needs_percent - needs_percent
            savings_percent = max(0, savings_percent - overage)
    
    total_savings = total_income - total_needs - total_wants
    
    budget.update({
        "income": total_income,
        "total_needs": total_needs,
        "total_wants": total_wants,
        "total_savings": total_savings,
        "needs_percent": needs_percent,
        "wants_percent": wants_percent,
        "savings_percent": int(savings_percent),
    })
    
    await db.budgets.update_one(
        {"month": month, "year": year},
        {"$set": budget},
        upsert=True
    )
    
    return budget

# ==================== PROFILES ====================

@api_router.get("/profiles", response_model=List[BudgetProfile])
async def get_profiles():
    profiles = await db.profiles.find({}, {"_id": 0}).to_list(100)
    return profiles

@api_router.put("/profiles/personnalise")
async def update_custom_profile(data: CustomProfileCreate):
    if data.savings_percent < 0 or data.savings_percent > 45:
        raise HTTPException(status_code=400, detail="Le % d'épargne doit être entre 0 et 45")
    
    needs_percent = 50
    savings_percent = data.savings_percent
    wants_percent = 100 - needs_percent - savings_percent
    
    await db.profiles.update_one(
        {"name": "Personnalisé"},
        {"$set": {
            "needs_percent": needs_percent,
            "wants_percent": wants_percent,
            "savings_percent": savings_percent,
        }}
    )
    
    return {"name": "Personnalisé", "needs_percent": needs_percent, "wants_percent": wants_percent, "savings_percent": savings_percent}

# ==================== CATEGORIES ====================

@api_router.get("/categories", response_model=List[CustomCategory])
async def get_categories():
    return await db.categories.find({}, {"_id": 0}).to_list(1000)

@api_router.post("/categories", response_model=CustomCategory)
async def create_category(category: CategoryCreate):
    cat_id = str(uuid.uuid4())
    new_category = {"id": cat_id, **category.model_dump()}
    await db.categories.insert_one(new_category)
    return new_category

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str):
    # Don't allow deleting default categories
    if category_id in ['loyer', 'assurance', 'courses', 'abonnements']:
        raise HTTPException(status_code=400, detail="Catégorie par défaut non supprimable")
    
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Catégorie non trouvée")
    
    # Delete associated expenses
    deleted_expenses = await db.expenses.find({"category_id": category_id}, {"_id": 0}).to_list(1000)
    await db.expenses.delete_many({"category_id": category_id})
    
    # Recalculate affected budgets
    affected_months = set((e["month"], e["year"]) for e in deleted_expenses)
    for month, year in affected_months:
        await recalculate_budget(month, year)
    
    return {"message": "Catégorie supprimée"}

# ==================== INCOMES ====================

@api_router.get("/incomes/{month}/{year}", response_model=List[Income])
async def get_incomes(month: int, year: int):
    return await db.incomes.find({"month": month, "year": year}, {"_id": 0}).to_list(100)

@api_router.post("/incomes", response_model=Income)
async def create_income(income_data: IncomeCreate):
    income_id = str(uuid.uuid4())
    new_income = {
        "id": income_id,
        "date": datetime.now(timezone.utc).isoformat(),
        **income_data.model_dump()
    }
    await db.incomes.insert_one(new_income)
    await recalculate_budget(income_data.month, income_data.year)
    return new_income

@api_router.delete("/incomes/{income_id}")
async def delete_income(income_id: str):
    income = await db.incomes.find_one({"id": income_id}, {"_id": 0})
    if not income:
        raise HTTPException(status_code=404, detail="Revenu non trouvé")
    
    await db.incomes.delete_one({"id": income_id})
    await recalculate_budget(income["month"], income["year"])
    return {"message": "Revenu supprimé"}

# ==================== BUDGETS ====================

@api_router.get("/budgets/year/{year}", response_model=List[MonthlyBudget])
async def get_yearly_budgets(year: int):
    budgets = await db.budgets.find({"year": year}, {"_id": 0}).sort("month").to_list(12)
    return budgets

@api_router.get("/budgets/{month}/{year}", response_model=MonthlyBudget)
async def get_budget(month: int, year: int):
    budget = await db.budgets.find_one({"month": month, "year": year}, {"_id": 0})
    if not budget:
        # Initialize empty budget
        budget = await recalculate_budget(month, year)
    return budget

@api_router.put("/budgets/profile")
async def change_budget_profile(data: ProfileChange):
    profile = await db.profiles.find_one({"name": data.profile_name}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profil non trouvé")
    
    await db.budgets.update_one(
        {"month": data.month, "year": data.year},
        {"$set": {"profile_name": data.profile_name}},
        upsert=True
    )
    
    return await recalculate_budget(data.month, data.year)

@api_router.put("/budgets/{month}/{year}/actual-savings", response_model=MonthlyBudget)
async def update_actual_savings(month: int, year: int, data: ActualSavingsUpdate):
    await db.budgets.update_one(
        {"month": month, "year": year},
        {"$set": {"actual_savings": data.actual_savings}},
        upsert=True
    )
    budget = await db.budgets.find_one({"month": month, "year": year}, {"_id": 0})
    return budget

@api_router.get("/budgets/total-actual-savings")
async def get_total_actual_savings():
    budgets = await db.budgets.find({}, {"_id": 0}).to_list(1000)
    total = sum(b.get("actual_savings", 0) for b in budgets)
    return {"total_actual_savings": total}

# ==================== EXPENSES ====================

@api_router.get("/expenses/{month}/{year}", response_model=List[Expense])
async def get_expenses(month: int, year: int):
    return await db.expenses.find({"month": month, "year": year}, {"_id": 0}).to_list(1000)

@api_router.post("/expenses", response_model=Expense)
async def create_expense(expense_data: ExpenseCreate):
    expense_id = str(uuid.uuid4())
    new_expense = {
        "id": expense_id,
        "date": datetime.now(timezone.utc).isoformat(),
        **expense_data.model_dump()
    }
    await db.expenses.insert_one(new_expense)
    await recalculate_budget(expense_data.month, expense_data.year)
    return new_expense

@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str):
    expense = await db.expenses.find_one({"id": expense_id}, {"_id": 0})
    if not expense:
        raise HTTPException(status_code=404, detail="Dépense non trouvée")
    
    await db.expenses.delete_one({"id": expense_id})
    await recalculate_budget(expense["month"], expense["year"])
    return {"message": "Dépense supprimée"}

# ==================== SAVINGS GOALS ====================

@api_router.get("/savings-goals", response_model=List[SavingsGoal])
async def get_savings_goals():
    return await db.savings_goals.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)

@api_router.post("/savings-goals", response_model=SavingsGoal)
async def create_savings_goal(goal_data: SavingsGoalCreate):
    goal_id = str(uuid.uuid4())
    new_goal = {
        "id": goal_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        **goal_data.model_dump()
    }
    await db.savings_goals.insert_one(new_goal)
    return new_goal

@api_router.put("/savings-goals/{goal_id}", response_model=SavingsGoal)
async def update_savings_goal(goal_id: str, goal_data: SavingsGoalUpdate):
    update_dict = {k: v for k, v in goal_data.model_dump().items() if v is not None}
    result = await db.savings_goals.update_one({"id": goal_id}, {"$set": update_dict})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Objectif non trouvé")
    return await db.savings_goals.find_one({"id": goal_id}, {"_id": 0})

@api_router.delete("/savings-goals/{goal_id}")
async def delete_savings_goal(goal_id: str):
    result = await db.savings_goals.delete_one({"id": goal_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Objectif non trouvé")
    return {"message": "Objectif supprimé"}

# ==================== APP CONFIG ====================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
