import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AnnualView = () => {
  const navigate = useNavigate();
  const [year, setYear] = useState(new Date().getFullYear());
  const [yearlyData, setYearlyData] = useState([]);
  const [loading, setLoading] = useState(true);

  const monthNames = [
    "Jan", "Fév", "Mar", "Avr", "Mai", "Juin",
    "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"
  ];

  useEffect(() => {
    loadYearlyData();
  }, [year]);

  const loadYearlyData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/budgets/year/${year}`);
      const budgets = response.data;
      
      // Create data for all 12 months
      const chartData = [];
      for (let i = 1; i <= 12; i++) {
        const monthBudget = budgets.find(b => b.month === i);
        chartData.push({
          month: monthNames[i - 1],
          monthNum: i,
          Revenus: monthBudget?.income || 0,
          Besoins: monthBudget?.total_needs || 0,
          Loisirs: monthBudget?.total_wants || 0,
          Épargne: monthBudget?.total_savings || 0
        });
      }
      
      setYearlyData(chartData);
    } catch (error) {
      console.error("Erreur lors du chargement:", error);
      toast.error("Erreur lors du chargement des données annuelles");
    } finally {
      setLoading(false);
    }
  };

  const totalIncome = yearlyData.reduce((sum, m) => sum + m.Revenus, 0);
  const totalNeeds = yearlyData.reduce((sum, m) => sum + m.Besoins, 0);
  const totalWants = yearlyData.reduce((sum, m) => sum + m.Loisirs, 0);
  const totalSavings = yearlyData.reduce((sum, m) => sum + m.Épargne, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#F9F8F6' }}>
        <div className="text-[#6B6A65] text-lg">Chargement...</div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#F9F8F6' }} className="min-h-screen">
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#E5E0D8', backgroundColor: '#FFFFFF' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <Button
              data-testid="back-to-dashboard-btn"
              onClick={() => navigate('/')}
              variant="ghost"
              style={{ color: '#2C5E4E' }}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour
            </Button>
            <div className="flex items-center gap-4">
              <Button
                data-testid="prev-year-btn"
                onClick={() => setYear(year - 1)}
                style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A' }}
              >
                {year - 1}
              </Button>
              <div className="text-2xl sm:text-3xl tracking-tight font-medium" style={{ color: '#2A2A2A' }}>
                {year}
              </div>
              <Button
                data-testid="next-year-btn"
                onClick={() => setYear(year + 1)}
                style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A' }}
              >
                {year + 1}
              </Button>
            </div>
          </div>
          <h1 className="text-4xl sm:text-5xl tracking-tight font-medium" style={{ color: '#2A2A2A' }}>
            Vue Annuelle
          </h1>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="annual-income-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Revenus
            </div>
            <div className="mono-font text-2xl font-medium" style={{ color: '#2A2A2A' }} data-testid="annual-income-value">
              {totalIncome.toFixed(2)} €
            </div>
          </div>

          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="annual-needs-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Besoins
            </div>
            <div className="mono-font text-2xl font-medium" style={{ color: '#D97757' }} data-testid="annual-needs-value">
              {totalNeeds.toFixed(2)} €
            </div>
          </div>

          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="annual-wants-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Loisirs
            </div>
            <div className="mono-font text-2xl font-medium" style={{ color: '#E2C391' }} data-testid="annual-wants-value">
              {totalWants.toFixed(2)} €
            </div>
          </div>

          <div
            className="p-6 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="annual-savings-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Épargne
            </div>
            <div className="mono-font text-2xl font-medium" style={{ color: totalSavings < 0 ? '#B91C1C' : '#2C5E4E' }} data-testid="annual-savings-value">
              {totalSavings.toFixed(2)} €
            </div>
          </div>
        </div>

        {/* Chart */}
        <div
          className="p-8 rounded-xl border"
          style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
          data-testid="annual-chart"
        >
          <h2 className="text-2xl sm:text-3xl tracking-tight font-medium mb-6" style={{ color: '#2A2A2A' }}>
            Comparaison Mensuelle
          </h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={yearlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
              <XAxis dataKey="month" stroke="#6B6A65" />
              <YAxis stroke="#6B6A65" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E5E0D8',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Bar dataKey="Revenus" fill="#2C5E4E" />
              <Bar dataKey="Besoins" fill="#D97757" />
              <Bar dataKey="Loisirs" fill="#E2C391" />
              <Bar dataKey="Épargne" fill="#2C5E4E" opacity={0.6} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default AnnualView;
