import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { PiggyBank, Edit2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ActualSavingsSection = ({ budget, month, year, onChanged }) => {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(budget?.actual_savings || 0);
  const [totalActual, setTotalActual] = useState(0);

  useEffect(() => {
    setAmount(budget?.actual_savings || 0);
  }, [budget]);

  useEffect(() => {
    loadTotal();
  }, [budget]);

  const loadTotal = async () => {
    try {
      const response = await axios.get(`${API}/budgets/total-actual-savings`);
      setTotalActual(response.data.total_actual_savings);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSave = async () => {
    try {
      await axios.put(`${API}/budgets/${month}/${year}/actual-savings`, {
        actual_savings: parseFloat(amount) || 0
      });
      toast.success("Épargne réelle mise à jour");
      setEditing(false);
      onChanged();
      loadTotal();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const theoreticalSavings = budget?.total_savings || 0;
  const actualSavings = budget?.actual_savings || 0;
  const difference = actualSavings - theoreticalSavings;

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="actual-savings-section"
    >
      <div className="flex items-center gap-2 mb-4">
        <PiggyBank className="h-5 w-5" style={{ color: '#2C5E4E' }} />
        <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
          Épargne réelle
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Théorique */}
        <div className="p-4 rounded-lg" style={{ backgroundColor: '#F2EFE9' }}>
          <div className="text-xs uppercase tracking-wider mb-1" style={{ color: '#6B6A65' }}>
            Théorique (calculée)
          </div>
          <div className="mono-font text-xl font-medium" style={{ color: theoreticalSavings < 0 ? '#B91C1C' : '#2A2A2A' }} data-testid="theoretical-savings-value">
            {theoreticalSavings.toFixed(2)} €
          </div>
          <div className="text-xs mt-1" style={{ color: '#6B6A65' }}>
            Revenus - Dépenses
          </div>
        </div>

        {/* Réelle - editable */}
        <div className="p-4 rounded-lg" style={{ backgroundColor: '#F0F4F2', border: '1px solid #2C5E4E' }}>
          <div className="flex items-center justify-between mb-1">
            <div className="text-xs uppercase tracking-wider" style={{ color: '#6B6A65' }}>
              Réelle (saisie)
            </div>
            {!editing && (
              <Button
                data-testid="edit-actual-savings-btn"
                size="sm"
                variant="ghost"
                onClick={() => setEditing(true)}
                style={{ color: '#2C5E4E' }}
                className="h-6 px-2"
              >
                <Edit2 className="h-3 w-3" />
              </Button>
            )}
          </div>
          {editing ? (
            <div className="flex items-center gap-1 mt-1">
              <Input
                data-testid="actual-savings-input"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-8 text-base mono-font"
                style={{ backgroundColor: '#FFFFFF', borderColor: '#2C5E4E' }}
                autoFocus
              />
              <Button
                data-testid="save-actual-savings-btn"
                size="sm"
                onClick={handleSave}
                style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
                className="h-8 w-8 p-0"
              >
                <Check className="h-3 w-3" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => { setAmount(actualSavings); setEditing(false); }}
                className="h-8 w-8 p-0"
                style={{ color: '#6B6A65' }}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <div className="mono-font text-xl font-medium" style={{ color: '#2C5E4E' }} data-testid="actual-savings-value">
              {actualSavings.toFixed(2)} €
            </div>
          )}
          <div className="text-xs mt-1" style={{ color: '#6B6A65' }}>
            Ce que vous avez vraiment mis de côté
          </div>
        </div>

        {/* Cumul */}
        <div className="p-4 rounded-lg" style={{ backgroundColor: '#2C5E4E' }}>
          <div className="text-xs uppercase tracking-wider mb-1" style={{ color: '#E5E0D8' }}>
            Cumul total
          </div>
          <div className="mono-font text-xl font-medium" style={{ color: '#FFFFFF' }} data-testid="total-actual-savings-value">
            {totalActual.toFixed(2)} €
          </div>
          <div className="text-xs mt-1" style={{ color: '#E5E0D8' }}>
            Tous les mois confondus
          </div>
        </div>
      </div>

      {actualSavings !== 0 && (
        <div className="mt-4 text-sm text-center" style={{ color: difference >= 0 ? '#2C5E4E' : '#B91C1C' }}>
          {difference >= 0 ? '↑' : '↓'} {Math.abs(difference).toFixed(2)} € par rapport au théorique
        </div>
      )}
    </div>
  );
};

export default ActualSavingsSection;
