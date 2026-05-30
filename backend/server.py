from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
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

class Expense(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    category_id: str
    category_name: str
    amount: float
    date: str
    type: Literal["need", "want"]
    month: int
    year: int

class MonthlyBudget(BaseModel):
    model_config = ConfigDict(extra="ignore")
    month: int
    year: int
    income: float
    profile_name: str
    needs_percent: int
    wants_percent: int
    savings_percent: int
    total_needs: float = 0.0
    total_wants: float = 0.0
    total_savings: float = 0.0

class ExpenseCreate(BaseModel):
    category_id: str
    category_name: str
    amount: float
    type: Literal["need", "want"]
    month: int
    year: int

class CategoryCreate(BaseModel):
    name: str
    type: Literal["need", "want"]

class BudgetCreate(BaseModel):
    month: int
    year: int
    income: float
    profile_name: str

class BudgetUpdate(BaseModel):
    income: Optional[float] = None
    profile_name: Optional[str] = None
    needs_percent: Optional[int] = None
    wants_percent: Optional[int] = None
    savings_percent: Optional[int] = None

# Initialize default profiles
@app.on_event("startup")
async def init_default_profiles():
    profiles_count = await db.profiles.count_documents({})
    if profiles_count == 0:
        default_profiles = [
            {"name": "Standard", "needs_percent": 50, "wants_percent": 30, "savings_percent": 20, "is_custom": False},
            {"name": "Fêtard", "needs_percent": 50, "wants_percent": 40, "savings_percent": 10, "is_custom": False},
            {"name": "Rat", "needs_percent": 50, "wants_percent": 15, "savings_percent": 35, "is_custom": False},
        ]
        await db.profiles.insert_many(default_profiles)
    
    # Initialize default categories
    categories_count = await db.categories.count_documents({})
    if categories_count == 0:
        default_categories = [
            {"id": "loyer", "name": "Loyer", "type": "need"},
            {"id": "assurance", "name": "Assurance", "type": "need"},
            {"id": "courses", "name": "Courses", "type": "need"},
            {"id": "abonnements", "name": "Abonnements", "type": "need"},
        ]
        await db.categories.insert_many(default_categories)

# Profile Routes
@api_router.get("/profiles", response_model=List[BudgetProfile])
async def get_profiles():
    profiles = await db.profiles.find({}, {"_id": 0}).to_list(100)
    return profiles

@api_router.post("/profiles", response_model=BudgetProfile)
async def create_custom_profile(profile: BudgetProfile):
    profile.is_custom = True
    profile.name = "Personnalisé"
    # Update or insert custom profile
    await db.profiles.update_one(
        {"name": "Personnalisé"},
        {"$set": profile.model_dump()},
        upsert=True
    )
    return profile

# Category Routes
@api_router.get("/categories", response_model=List[CustomCategory])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(1000)
    return categories

@api_router.post("/categories", response_model=CustomCategory)
async def create_category(category: CategoryCreate):
    import uuid
    cat_id = str(uuid.uuid4())
    new_category = CustomCategory(id=cat_id, **category.model_dump())
    await db.categories.insert_one(new_category.model_dump())
    return new_category

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str):
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Catégorie non trouvée")
    # Also delete associated expenses
    await db.expenses.delete_many({"category_id": category_id})
    return {"message": "Catégorie supprimée"}

# Budget Routes
@api_router.get("/budgets/{month}/{year}", response_model=MonthlyBudget)
async def get_budget(month: int, year: int):
    budget = await db.budgets.find_one({"month": month, "year": year}, {"_id": 0})
    if not budget:
        # Return empty budget with Standard profile
        return MonthlyBudget(
            month=month,
            year=year,
            income=0.0,
            profile_name="Standard",
            needs_percent=50,
            wants_percent=30,
            savings_percent=20
        )
    return budget

@api_router.post("/budgets", response_model=MonthlyBudget)
async def create_or_update_budget(budget_data: BudgetCreate):
    # Get profile percentages
    profile = await db.profiles.find_one({"name": budget_data.profile_name}, {"_id": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="Profil non trouvé")
    
    # Calculate totals from expenses
    expenses = await db.expenses.find(
        {"month": budget_data.month, "year": budget_data.year},
        {"_id": 0}
    ).to_list(1000)
    
    total_needs = sum(e["amount"] for e in expenses if e["type"] == "need")
    total_wants = sum(e["amount"] for e in expenses if e["type"] == "want")
    
    # Calculate savings
    total_expenses = total_needs + total_wants
    total_savings = budget_data.income - total_expenses
    
    # Adjust percentages if needs exceed target
    needs_percent = profile["needs_percent"]
    wants_percent = profile["wants_percent"]
    savings_percent = profile["savings_percent"]
    
    if budget_data.income > 0:
        actual_needs_percent = (total_needs / budget_data.income) * 100
        if actual_needs_percent > needs_percent:
            # Adjust savings and wants proportionally
            overage = actual_needs_percent - needs_percent
            savings_percent = max(0, savings_percent - overage)
    
    budget = MonthlyBudget(
        month=budget_data.month,
        year=budget_data.year,
        income=budget_data.income,
        profile_name=budget_data.profile_name,
        needs_percent=needs_percent,
        wants_percent=wants_percent,
        savings_percent=int(savings_percent),
        total_needs=total_needs,
        total_wants=total_wants,
        total_savings=total_savings
    )
    
    await db.budgets.update_one(
        {"month": budget_data.month, "year": budget_data.year},
        {"$set": budget.model_dump()},
        upsert=True
    )
    
    return budget

@api_router.put("/budgets/{month}/{year}", response_model=MonthlyBudget)
async def update_budget(month: int, year: int, update_data: BudgetUpdate):
    budget = await db.budgets.find_one({"month": month, "year": year}, {"_id": 0})
    if not budget:
        raise HTTPException(status_code=404, detail="Budget non trouvé")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    # If profile changed, update percentages
    if "profile_name" in update_dict:
        profile = await db.profiles.find_one({"name": update_dict["profile_name"]}, {"_id": 0})
        if profile:
            update_dict["needs_percent"] = profile["needs_percent"]
            update_dict["wants_percent"] = profile["wants_percent"]
            update_dict["savings_percent"] = profile["savings_percent"]
    
    # Recalculate savings
    if "income" in update_dict or "profile_name" in update_dict:
        income = update_dict.get("income", budget["income"])
        total_needs = budget["total_needs"]
        total_wants = budget["total_wants"]
        update_dict["total_savings"] = income - total_needs - total_wants
    
    await db.budgets.update_one(
        {"month": month, "year": year},
        {"$set": update_dict}
    )
    
    updated_budget = await db.budgets.find_one({"month": month, "year": year}, {"_id": 0})
    return updated_budget

@api_router.get("/budgets/year/{year}", response_model=List[MonthlyBudget])
async def get_yearly_budgets(year: int):
    budgets = await db.budgets.find({"year": year}, {"_id": 0}).sort("month").to_list(12)
    return budgets

# Expense Routes
@api_router.get("/expenses/{month}/{year}", response_model=List[Expense])
async def get_expenses(month: int, year: int):
    expenses = await db.expenses.find(
        {"month": month, "year": year},
        {"_id": 0}
    ).to_list(1000)
    return expenses

@api_router.post("/expenses", response_model=Expense)
async def create_expense(expense_data: ExpenseCreate):
    import uuid
    from datetime import datetime
    
    expense_id = str(uuid.uuid4())
    date_str = datetime.now(timezone.utc).isoformat()
    
    expense = Expense(
        id=expense_id,
        date=date_str,
        **expense_data.model_dump()
    )
    
    await db.expenses.insert_one(expense.model_dump())
    
    # Update budget totals
    budget = await db.budgets.find_one(
        {"month": expense_data.month, "year": expense_data.year},
        {"_id": 0}
    )
    
    if budget:
        if expense_data.type == "need":
            new_total_needs = budget["total_needs"] + expense_data.amount
            await db.budgets.update_one(
                {"month": expense_data.month, "year": expense_data.year},
                {"$set": {
                    "total_needs": new_total_needs,
                    "total_savings": budget["income"] - new_total_needs - budget["total_wants"]
                }}
            )
        else:
            new_total_wants = budget["total_wants"] + expense_data.amount
            await db.budgets.update_one(
                {"month": expense_data.month, "year": expense_data.year},
                {"$set": {
                    "total_wants": new_total_wants,
                    "total_savings": budget["income"] - budget["total_needs"] - new_total_wants
                }}
            )
    
    return expense

@api_router.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str):
    expense = await db.expenses.find_one({"id": expense_id}, {"_id": 0})
    if not expense:
        raise HTTPException(status_code=404, detail="Dépense non trouvée")
    
    await db.expenses.delete_one({"id": expense_id})
    
    # Update budget totals
    budget = await db.budgets.find_one(
        {"month": expense["month"], "year": expense["year"]},
        {"_id": 0}
    )
    
    if budget:
        if expense["type"] == "need":
            new_total_needs = max(0, budget["total_needs"] - expense["amount"])
            await db.budgets.update_one(
                {"month": expense["month"], "year": expense["year"]},
                {"$set": {
                    "total_needs": new_total_needs,
                    "total_savings": budget["income"] - new_total_needs - budget["total_wants"]
                }}
            )
        else:
            new_total_wants = max(0, budget["total_wants"] - expense["amount"])
            await db.budgets.update_one(
                {"month": expense["month"], "year": expense["year"]},
                {"$set": {
                    "total_wants": new_total_wants,
                    "total_savings": budget["income"] - budget["total_needs"] - new_total_wants
                }}
            )
    
    return {"message": "Dépense supprimée"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
