import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const IncomeSection = ({ incomes, month, year, onIncomeChanged }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);

  const handleAdd = async () => {
    if (!name.trim() || !amount) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    try {
      await axios.post(`${API}/incomes`, {
        name,
        amount: parseFloat(amount),
        month,
        year
      });
      toast.success("Revenu ajouté");
      setName("");
      setAmount("");
      setDialogOpen(false);
      onIncomeChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'ajout");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/incomes/${id}`);
      toast.success("Revenu supprimé");
      onIncomeChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression");
    }
  };

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="income-section"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5" style={{ color: '#2C5E4E' }} />
          <div>
            <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
              Revenus du mois
            </div>
            <div className="mono-font text-2xl font-medium mt-1" style={{ color: '#2A2A2A' }} data-testid="total-income-value">
              {totalIncome.toFixed(2)} €
            </div>
          </div>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-income-btn"
              size="sm"
              disabled={incomes.length >= 5}
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
            >
              <Plus className="h-4 w-4 mr-1" /> Ajouter
            </Button>
          </DialogTrigger>
          <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#2A2A2A' }}>Ajouter un revenu</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="income-name" style={{ color: '#2A2A2A' }}>Nom du revenu</Label>
                <Input
                  id="income-name"
                  data-testid="income-name-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Salaire, Freelance, etc."
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                />
              </div>
              <div>
                <Label htmlFor="income-amount" style={{ color: '#2A2A2A' }}>Montant (€)</Label>
                <Input
                  id="income-amount"
                  data-testid="income-amount-input"
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                />
              </div>
              <Button
                data-testid="save-income-btn"
                onClick={handleAdd}
                style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
                className="w-full"
              >
                Enregistrer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        {incomes.length === 0 ? (
          <div className="text-center py-6 text-sm" style={{ color: '#6B6A65' }}>
            Aucun revenu enregistré. Cliquez sur "Ajouter" pour commencer.
          </div>
        ) : (
          incomes.map((income) => (
            <div
              key={income.id}
              className="flex items-center justify-between p-3 rounded-lg"
              style={{ backgroundColor: '#F2EFE9' }}
              data-testid={`income-${income.id}`}
            >
              <div className="flex-1">
                <div style={{ color: '#2A2A2A', fontWeight: 500 }}>{income.name}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="mono-font font-medium" style={{ color: '#2C5E4E' }}>
                  +{income.amount.toFixed(2)} €
                </div>
                <Button
                  data-testid={`delete-income-${income.id}`}
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(income.id)}
                  style={{ color: '#B91C1C' }}
                  className="hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default IncomeSection;
