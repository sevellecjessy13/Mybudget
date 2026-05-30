import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AnnualView = () => {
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
      
      const chartData = [];
      for (let i = 1; i <= 12; i++) {
        const monthBudget = budgets.find(b => b.month === i);
        chartData.push({
          month: monthNames[i - 1],
          monthNum: i,
          Revenus: monthBudget?.income || 0,
          Besoins: monthBudget?.total_needs || 0,
          Loisirs: monthBudget?.total_wants || 0,
          "Épargne théorique": monthBudget?.total_savings || 0,
          "Épargne réelle": monthBudget?.actual_savings || 0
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
  const totalActualSavings = yearlyData.reduce((sum, m) => sum + m["Épargne réelle"], 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div style={{ color: '#6B6A65' }}>Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#E5E0D8', backgroundColor: '#FFFFFF' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl tracking-tight font-medium" style={{ color: '#2A2A2A' }}>
                Vue Annuelle
              </h1>
              <p className="text-sm mt-1" style={{ color: '#6B6A65' }}>
                Comparez vos mois et analysez vos tendances
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                data-testid="prev-year-btn"
                onClick={() => setYear(year - 1)}
                variant="outline"
                style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A', borderColor: '#E5E0D8' }}
              >
                {year - 1}
              </Button>
              <div className="text-2xl font-medium px-4 mono-font" style={{ color: '#2A2A2A' }} data-testid="current-year-label">
                {year}
              </div>
              <Button
                data-testid="next-year-btn"
                onClick={() => setYear(year + 1)}
                variant="outline"
                style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A', borderColor: '#E5E0D8' }}
              >
                {year + 1}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="annual-income-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Revenus
            </div>
            <div className="mono-font text-xl font-medium" style={{ color: '#2C5E4E' }} data-testid="annual-income-value">
              {totalIncome.toFixed(2)} €
            </div>
          </div>

          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="annual-needs-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Besoins
            </div>
            <div className="mono-font text-xl font-medium" style={{ color: '#D97757' }} data-testid="annual-needs-value">
              {totalNeeds.toFixed(2)} €
            </div>
          </div>

          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="annual-wants-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Loisirs
            </div>
            <div className="mono-font text-xl font-medium" style={{ color: '#E2C391' }} data-testid="annual-wants-value">
              {totalWants.toFixed(2)} €
            </div>
          </div>

          <div
            className="p-5 rounded-xl border"
            style={{ backgroundColor: '#F0F4F2', borderColor: '#2C5E4E' }}
            data-testid="annual-savings-card"
          >
            <div className="text-xs uppercase tracking-wider font-medium mb-2" style={{ color: '#6B6A65' }}>
              Total Épargne réelle
            </div>
            <div className="mono-font text-xl font-medium" style={{ color: '#2C5E4E' }} data-testid="annual-savings-value">
              {totalActualSavings.toFixed(2)} €
            </div>
          </div>
        </div>

        {/* Chart */}
        <div
          className="p-8 rounded-xl border"
          style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
          data-testid="annual-chart"
        >
          <h2 className="text-2xl tracking-tight font-medium mb-6" style={{ color: '#2A2A2A' }}>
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
                formatter={(value) => `${value.toFixed(2)} €`}
              />
              <Legend />
              <Bar dataKey="Revenus" fill="#2C5E4E" />
              <Bar dataKey="Besoins" fill="#D97757" />
              <Bar dataKey="Loisirs" fill="#E2C391" />
              <Bar dataKey="Épargne réelle" fill="#224A3D" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default AnnualView;
