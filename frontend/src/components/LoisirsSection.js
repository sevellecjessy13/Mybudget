import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LoisirsSection = ({ expenses, month, year, onChanged }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const wants = expenses.filter(e => e.type === "want");
  const totalWants = wants.reduce((sum, e) => sum + e.amount, 0);

  const handleAdd = async () => {
    if (!name.trim() || !amount) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }
    try {
      await axios.post(`${API}/expenses`, {
        name,
        amount: parseFloat(amount),
        type: "want",
        month,
        year
      });
      toast.success("Loisir ajouté");
      setName("");
      setAmount("");
      setDialogOpen(false);
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'ajout");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/expenses/${id}`);
      toast.success("Loisir supprimé");
      onChanged();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression");
    }
  };

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="loisirs-section"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" style={{ color: '#E2C391' }} />
          <div>
            <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
              Loisirs
            </div>
            <div className="mono-font text-2xl font-medium mt-1" style={{ color: '#E2C391' }} data-testid="total-wants-value">
              {totalWants.toFixed(2)} €
            </div>
          </div>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-loisir-btn"
              size="sm"
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
            >
              <Plus className="h-4 w-4 mr-1" /> Ajouter
            </Button>
          </DialogTrigger>
          <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#2A2A2A' }}>Ajouter un loisir</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="loisir-name" style={{ color: '#2A2A2A' }}>Nom du loisir</Label>
                <Input
                  id="loisir-name"
                  data-testid="loisir-name-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Cinéma, Restaurant, etc."
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                />
              </div>
              <div>
                <Label htmlFor="loisir-amount" style={{ color: '#2A2A2A' }}>Montant (€)</Label>
                <Input
                  id="loisir-amount"
                  data-testid="loisir-amount-input"
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                />
              </div>
              <Button
                data-testid="save-loisir-btn"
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

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {wants.length === 0 ? (
          <div className="text-center py-6 text-sm" style={{ color: '#6B6A65' }}>
            Aucun loisir enregistré pour ce mois.
          </div>
        ) : (
          wants.map((expense) => (
            <div
              key={expense.id}
              className="flex items-center justify-between p-3 rounded-lg"
              style={{ backgroundColor: '#F2EFE9' }}
              data-testid={`loisir-${expense.id}`}
            >
              <div className="flex-1">
                <div style={{ color: '#2A2A2A', fontWeight: 500 }}>{expense.name}</div>
                <div className="text-xs" style={{ color: '#6B6A65' }}>
                  {new Date(expense.date).toLocaleDateString('fr-FR')}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="mono-font font-medium" style={{ color: '#E2C391' }}>
                  {expense.amount.toFixed(2)} €
                </div>
                <Button
                  data-testid={`delete-loisir-${expense.id}`}
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(expense.id)}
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

export default LoisirsSection;
