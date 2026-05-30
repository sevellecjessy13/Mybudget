import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { AlertCircle } from "lucide-react";

const BudgetVisualization = ({ budget, targetNeeds, targetWants, targetSavings }) => {
  if (!budget || !budget.income || budget.income === 0) {
    return (
      <div
        className="p-8 rounded-xl border flex items-center justify-center"
        style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8', minHeight: '400px' }}
        data-testid="budget-visualization"
      >
        <div className="text-center" style={{ color: '#6B6A65' }}>
          <div className="text-lg">Entrez vos revenus pour visualiser votre budget</div>
        </div>
      </div>
    );
  }

  const actualNeeds = budget.total_needs || 0;
  const actualWants = budget.total_wants || 0;
  const actualSavings = budget.total_savings || 0;

  const needsPercent = budget.income > 0 ? (actualNeeds / budget.income) * 100 : 0;
  const wantsPercent = budget.income > 0 ? (actualWants / budget.income) * 100 : 0;
  const savingsPercent = budget.income > 0 ? (actualSavings / budget.income) * 100 : 0;

  const needsOverage = needsPercent > budget.needs_percent;

  const data = [
    { name: 'Besoins', value: actualNeeds, target: targetNeeds, color: '#D97757' },
    { name: 'Loisirs', value: actualWants, target: targetWants, color: '#E2C391' },
    { name: 'Épargne', value: actualSavings > 0 ? actualSavings : 0, target: targetSavings, color: '#2C5E4E' }
  ].filter(item => item.value > 0);

  return (
    <div
      className="p-8 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="budget-visualization"
    >
      <h2 className="text-2xl sm:text-3xl tracking-tight font-medium mb-2" style={{ color: '#2A2A2A' }}>
        Répartition Budgétaire
      </h2>
      <div className="text-sm mb-6" style={{ color: '#6B6A65' }}>
        Règle {budget.needs_percent}/{budget.wants_percent}/{budget.savings_percent}
      </div>

      {needsOverage && (
        <div
          className="flex items-start gap-2 p-4 rounded-lg mb-6"
          style={{ backgroundColor: '#FEF2F2', borderLeft: '4px solid #B91C1C' }}
          data-testid="budget-warning"
        >
          <AlertCircle className="h-5 w-5 mt-0.5" style={{ color: '#B91C1C' }} />
          <div>
            <div className="font-medium" style={{ color: '#B91C1C' }}>Attention</div>
            <div className="text-sm" style={{ color: '#B91C1C' }}>
              Vos besoins dépassent {budget.needs_percent}% de vos revenus. Votre épargne est réduite.
            </div>
          </div>
        </div>
      )}

      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E5E0D8',
              borderRadius: '8px'
            }}
            formatter={(value) => `${value.toFixed(2)} €`}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>

      <div className="grid grid-cols-3 gap-4 mt-6">
        <div data-testid="needs-comparison">
          <div className="text-xs uppercase tracking-wider font-medium mb-1" style={{ color: '#6B6A65' }}>
            Besoins
          </div>
          <div className="mono-font text-lg font-medium" style={{ color: '#D97757' }}>
            {actualNeeds.toFixed(2)} €
          </div>
          <div className="text-xs" style={{ color: '#6B6A65' }}>
            Objectif: {targetNeeds.toFixed(2)} €
          </div>
        </div>

        <div data-testid="wants-comparison">
          <div className="text-xs uppercase tracking-wider font-medium mb-1" style={{ color: '#6B6A65' }}>
            Loisirs
          </div>
          <div className="mono-font text-lg font-medium" style={{ color: '#E2C391' }}>
            {actualWants.toFixed(2)} €
          </div>
          <div className="text-xs" style={{ color: '#6B6A65' }}>
            Objectif: {targetWants.toFixed(2)} €
          </div>
        </div>

        <div data-testid="savings-comparison">
          <div className="text-xs uppercase tracking-wider font-medium mb-1" style={{ color: '#6B6A65' }}>
            Épargne
          </div>
          <div className="mono-font text-lg font-medium" style={{ color: actualSavings < 0 ? '#B91C1C' : '#2C5E4E' }}>
            {actualSavings.toFixed(2)} €
          </div>
          <div className="text-xs" style={{ color: '#6B6A65' }}>
            Objectif: {targetSavings.toFixed(2)} €
          </div>
        </div>
      </div>
    </div>
  );
};

export default BudgetVisualization;
