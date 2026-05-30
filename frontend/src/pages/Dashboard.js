import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Calendar, TrendingUp, Wallet, PiggyBank, Plus } from "lucide-react";
import ProfileSelector from "@/components/ProfileSelector";
import IncomeSection from "@/components/IncomeSection";
import ExpenseCategories from "@/components/ExpenseCategories";
import BudgetVisualization from "@/components/BudgetVisualization";
import ExpenseList from "@/components/ExpenseList";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [budget, setBudget] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();

  const monthNames = [
    "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
  ];

  useEffect(() => {
    loadData();
  }, [month, year]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [profilesRes, categoriesRes, budgetRes, expensesRes] = await Promise.all([
        axios.get(`${API}/profiles`),
        axios.get(`${API}/categories`),
        axios.get(`${API}/budgets/${month}/${year}`),
        axios.get(`${API}/expenses/${month}/${year}`)
      ]);
      
      setProfiles(profilesRes.data);
      setCategories(categoriesRes.data);
      setBudget(budgetRes.data);
      setExpenses(expensesRes.data);
    } catch (error) {
      console.error("Erreur lors du chargement:", error);
      toast.error("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  };

  const handlePrevMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };

  const handleNextMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };

  const handleProfileChange = async (profileName) => {
    try {
      if (budget && budget.income > 0) {
        const response = await axios.put(`${API}/budgets/${month}/${year}`, {
          profile_name: profileName
        });
        setBudget(response.data);
        toast.success(`Profil changé: ${profileName}`);
      } else {
        // Just update locally if no income set yet
        const profile = profiles.find(p => p.name === profileName);
        if (profile) {
          setBudget(prev => ({
            ...prev,
            profile_name: profileName,
            needs_percent: profile.needs_percent,
            wants_percent: profile.wants_percent,
            savings_percent: profile.savings_percent
          }));
        }
      }
    } catch (error) {
      console.error("Erreur lors du changement de profil:", error);
      toast.error("Erreur lors du changement de profil");
    }
  };

  const handleIncomeUpdate = async (income) => {
    try {
      const response = await axios.post(`${API}/budgets`, {
        month,
        year,
        income,
        profile_name: budget?.profile_name || "Standard"
      });
      setBudget(response.data);
      toast.success("Revenus mis à jour");
    } catch (error) {
      console.error("Erreur lors de la mise à jour des revenus:", error);
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const handleExpenseAdded = () => {
    loadData();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-[#6B6A65] text-lg">Chargement...</div>
      </div>
    );
  }

  const targetNeeds = budget?.income ? (budget.income * budget.needs_percent / 100) : 0;
  const targetWants = budget?.income ? (budget.income * budget.wants_percent / 100) : 0;
  const targetSavings = budget?.income ? (budget.income * budget.savings_percent / 100) : 0;
  const actualSavings = budget?.total_savings || 0;

  return (
    <div style={{ backgroundColor: '#F9F8F6' }} className="min-h-screen">
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#E5E0D8', backgroundColor: '#FFFFFF' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-4xl sm:text-5xl tracking-tight font-medium" style={{ color: '#2A2A2A' }}>
              Suivi Financier
            </h1>
            <Button
              data-testid="annual-view-btn"
              onClick={() => navigate('/annual')}
              style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A' }}
              className="hover:opacity-80"
            >
              <Calendar className="mr-2 h-4 w-4" />
              Vue annuelle
            </Button>
          </div>
          
          {/* Month Navigator */}
          <div className="flex items-center justify-between" data-testid="month-navigator">
            <Button
              data-testid="prev-month-btn"
              onClick={handlePrevMonth}
              variant="ghost"
              size="icon"
              style={{ color: '#2C5E4E' }}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="text-2xl sm:text-3xl tracking-tight font-medium" style={{ color: '#2A2A2A' }}>
              {monthNames[month - 1]} {year}
            </div>
            <Button
              data-testid="next-month-btn"
              onClick={handleNextMonth}
              variant="ghost"
              size="icon"
              style={{ color: '#2C5E4E' }}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Selector */}
        <div className="mb-6">
          <ProfileSelector
            profiles={profiles}
            currentProfile={budget?.profile_name || "Standard"}
            onProfileChange={handleProfileChange}
          />
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="income-card"
          >
            <div className="flex items-center mb-2">
              <Wallet className="h-5 w-5 mr-2" style={{ color: '#2C5E4E' }} />
              <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
                Revenus
              </div>
            </div>
            <div className="mono-font text-3xl font-medium" style={{ color: '#2A2A2A' }} data-testid="total-income-value">
              {budget?.income?.toFixed(2) || '0.00'} €
            </div>
          </div>

          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="expenses-card"
          >
            <div className="flex items-center mb-2">
              <TrendingUp className="h-5 w-5 mr-2" style={{ color: '#D97757' }} />
              <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
                Dépenses totales
              </div>
            </div>
            <div className="mono-font text-3xl font-medium" style={{ color: '#2A2A2A' }} data-testid="total-expenses-value">
              {((budget?.total_needs || 0) + (budget?.total_wants || 0)).toFixed(2)} €
            </div>
          </div>

          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="savings-card"
          >
            <div className="flex items-center mb-2">
              <PiggyBank className="h-5 w-5 mr-2" style={{ color: '#2C5E4E' }} />
              <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
                Épargne
              </div>
            </div>
            <div className="mono-font text-3xl font-medium" style={{ color: actualSavings < 0 ? '#B91C1C' : '#2A2A2A' }} data-testid="total-savings-value">
              {actualSavings.toFixed(2)} €
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            <IncomeSection
              currentIncome={budget?.income || 0}
              onIncomeUpdate={handleIncomeUpdate}
            />
            
            <BudgetVisualization
              budget={budget}
              targetNeeds={targetNeeds}
              targetWants={targetWants}
              targetSavings={targetSavings}
            />
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <ExpenseCategories
              categories={categories}
              month={month}
              year={year}
              onExpenseAdded={handleExpenseAdded}
              onCategoriesChanged={loadData}
            />
            
            <ExpenseList
              expenses={expenses}
              categories={categories}
              month={month}
              year={year}
              onExpenseAdded={handleExpenseAdded}
              onExpenseDeleted={loadData}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
