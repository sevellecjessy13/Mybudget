import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DollarSign } from "lucide-react";

const IncomeSection = ({ currentIncome, onIncomeUpdate }) => {
  const [income, setIncome] = useState(currentIncome);
  const [editing, setEditing] = useState(false);

  const handleSave = () => {
    onIncomeUpdate(parseFloat(income) || 0);
    setEditing(false);
  };

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="income-section"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
          Revenus Mensuels
        </div>
        {!editing && (
          <Button
            data-testid="edit-income-btn"
            onClick={() => setEditing(true)}
            size="sm"
            style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A' }}
          >
            Modifier
          </Button>
        )}
      </div>

      {editing ? (
        <div className="space-y-4">
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4" style={{ color: '#6B6A65' }} />
            <Input
              data-testid="income-input"
              type="number"
              step="0.01"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="pl-10"
              placeholder="Entrez vos revenus"
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E5E0D8',
                color: '#2A2A2A'
              }}
            />
          </div>
          <div className="flex gap-2">
            <Button
              data-testid="save-income-btn"
              onClick={handleSave}
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
              className="flex-1"
            >
              Enregistrer
            </Button>
            <Button
              data-testid="cancel-income-btn"
              onClick={() => {
                setIncome(currentIncome);
                setEditing(false);
              }}
              style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A' }}
              className="flex-1"
            >
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <div className="mono-font text-3xl font-medium" style={{ color: '#2A2A2A' }}>
          {currentIncome.toFixed(2)} €
        </div>
      )}
    </div>
  );
};

export default IncomeSection;
