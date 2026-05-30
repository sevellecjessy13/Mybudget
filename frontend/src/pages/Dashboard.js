import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from "lucide-react";
import ProfileSelector from "@/components/ProfileSelector";
import IncomeSection from "@/components/IncomeSection";
import ChargesSection from "@/components/ChargesSection";
import LoisirsSection from "@/components/LoisirsSection";
import BudgetVisualization from "@/components/BudgetVisualization";
import ActualSavingsSection from "@/components/ActualSavingsSection";
import { Button } from "@/components/ui/button";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [budget, setBudget] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [incomes, setIncomes] = useState([]);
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
      const [profilesRes, categoriesRes, incomesRes, budgetRes, expensesRes] = await Promise.all([
        axios.get(`${API}/profiles`),
        axios.get(`${API}/categories`),
        axios.get(`${API}/incomes/${month}/${year}`),
        axios.get(`${API}/budgets/${month}/${year}`),
        axios.get(`${API}/expenses/${month}/${year}`)
      ]);
      
      setProfiles(profilesRes.data);
      setCategories(categoriesRes.data);
      setIncomes(incomesRes.data);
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
      await axios.put(`${API}/budgets/profile`, {
        profile_name: profileName,
        month,
        year
      });
      toast.success(`Profil: ${profileName}`);
      loadData();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors du changement de profil");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div style={{ color: '#6B6A65' }}>Chargement...</div>
      </div>
    );
  }

  const targetNeeds = budget?.income ? (budget.income * budget.needs_percent / 100) : 0;
  const targetWants = budget?.income ? (budget.income * budget.wants_percent / 100) : 0;
  const targetSavings = budget?.income ? (budget.income * budget.savings_percent / 100) : 0;
  const actualSavings = budget?.total_savings || 0;
  const totalExpenses = (budget?.total_needs || 0) + (budget?.total_wants || 0);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#E5E0D8', backgroundColor: '#FFFFFF' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-medium" style={{ color: '#2A2A2A' }}>
                Tableau de bord
              </h1>
              <p className="text-xs sm:text-sm mt-1" style={{ color: '#6B6A65' }}>
                Suivez vos finances en temps réel
              </p>
            </div>
          </div>
          
          {/* Month Navigator */}
          <div className="flex items-center justify-center gap-3 sm:gap-4" data-testid="month-navigator">
            <Button
              data-testid="prev-month-btn"
              onClick={handlePrevMonth}
              variant="ghost"
              size="icon"
              style={{ color: '#2C5E4E' }}
              className="h-11 w-11"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div className="text-lg sm:text-2xl tracking-tight font-medium min-w-[160px] sm:min-w-[200px] text-center" style={{ color: '#2A2A2A' }} data-testid="current-month-label">
              {monthNames[month - 1]} {year}
            </div>
            <Button
              data-testid="next-month-btn"
              onClick={handleNextMonth}
              variant="ghost"
              size="icon"
              style={{ color: '#2C5E4E' }}
              className="h-11 w-11"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Profile Selector with objectives in evidence */}
        <ProfileSelector
          profiles={profiles}
          currentProfile={budget?.profile_name || "Standard"}
          onProfileChange={handleProfileChange}
          onProfilesChanged={loadData}
        />

        {/* Top: Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div
            className="p-4 sm:p-5 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="income-summary-card"
          >
            <div className="text-[10px] sm:text-xs uppercase tracking-wider font-medium mb-1 sm:mb-2" style={{ color: '#6B6A65' }}>
              Revenus
            </div>
            <div className="mono-font text-lg sm:text-2xl font-medium" style={{ color: '#2C5E4E' }}>
              {budget?.income?.toFixed(2) || '0.00'} €
            </div>
          </div>

          <div
            className="p-4 sm:p-5 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="expenses-summary-card"
          >
            <div className="text-[10px] sm:text-xs uppercase tracking-wider font-medium mb-1 sm:mb-2" style={{ color: '#6B6A65' }}>
              Dépenses
            </div>
            <div className="mono-font text-lg sm:text-2xl font-medium" style={{ color: '#D97757' }}>
              {totalExpenses.toFixed(2)} €
            </div>
          </div>

          <div
            className="p-4 sm:p-5 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="savings-theoretical-card"
          >
            <div className="text-[10px] sm:text-xs uppercase tracking-wider font-medium mb-1 sm:mb-2" style={{ color: '#6B6A65' }}>
              Épargne théorique
            </div>
            <div className="mono-font text-lg sm:text-2xl font-medium flex items-center gap-1" style={{ color: actualSavings < 0 ? '#B91C1C' : '#2C5E4E' }}>
              {actualSavings < 0 ? <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5" /> : <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />}
              <span className="truncate">{actualSavings.toFixed(2)} €</span>
            </div>
          </div>

          <div
            className="p-4 sm:p-5 rounded-xl border"
            style={{ backgroundColor: '#F0F4F2', borderColor: '#2C5E4E' }}
            data-testid="savings-actual-card"
          >
            <div className="text-[10px] sm:text-xs uppercase tracking-wider font-medium mb-1 sm:mb-2" style={{ color: '#6B6A65' }}>
              Épargne réelle
            </div>
            <div className="mono-font text-lg sm:text-2xl font-medium" style={{ color: '#2C5E4E' }}>
              {(budget?.actual_savings || 0).toFixed(2)} €
            </div>
          </div>
        </div>

        {/* Main grid: 2 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <IncomeSection
            incomes={incomes}
            month={month}
            year={year}
            onIncomeChanged={loadData}
          />
          <BudgetVisualization
            budget={budget}
            targetNeeds={targetNeeds}
            targetWants={targetWants}
            targetSavings={targetSavings}
          />
        </div>

        {/* Two separate lists: Charges & Loisirs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChargesSection
            expenses={expenses}
            categories={categories}
            month={month}
            year={year}
            onChanged={loadData}
          />
          <LoisirsSection
            expenses={expenses}
            month={month}
            year={year}
            onChanged={loadData}
          />
        </div>

        {/* Actual savings section */}
        <ActualSavingsSection
          budget={budget}
          month={month}
          year={year}
          onChanged={loadData}
        />
      </div>
    </div>
  );
};

export default Dashboard;
