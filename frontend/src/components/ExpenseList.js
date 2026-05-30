import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ExpenseList = ({ expenses, categories, month, year, onExpenseAdded, onExpenseDeleted }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");

  const handleAddExpense = async () => {
    if (!categoryId || !amount) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    const category = categories.find(c => c.id === categoryId);
    if (!category) return;

    try {
      await axios.post(`${API}/expenses`, {
        category_id: category.id,
        category_name: category.name,
        amount: parseFloat(amount),
        type: "want",
        month,
        year
      });
      toast.success("Loisir ajouté");
      setAmount("");
      setCategoryId("");
      setDialogOpen(false);
      onExpenseAdded();
    } catch (error) {
      console.error("Erreur lors de l'ajout:", error);
      toast.error("Erreur lors de l'ajout du loisir");
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await axios.delete(`${API}/expenses/${expenseId}`);
      toast.success("Dépense supprimée");
      onExpenseDeleted();
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      toast.error("Erreur lors de la suppression");
    }
  };

  const wantExpenses = expenses.filter(e => e.type === "want");
  const totalWants = wantExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="expense-list"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
            Loisirs & Dépenses
          </div>
          <div className="mono-font text-xl font-medium mt-1" style={{ color: '#E2C391' }} data-testid="wants-total">
            {totalWants.toFixed(2)} €
          </div>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="add-want-expense-btn"
              size="sm"
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
            <DialogHeader>
              <DialogTitle style={{ color: '#2A2A2A' }}>Ajouter un loisir</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="expense-category" style={{ color: '#2A2A2A' }}>Catégorie</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger
                    id="expense-category"
                    data-testid="expense-category-select"
                    style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                  >
                    <SelectValue placeholder="Sélectionnez une catégorie" />
                  </SelectTrigger>
                  <SelectContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="want-amount" style={{ color: '#2A2A2A' }}>Montant (€)</Label>
                <Input
                  id="want-amount"
                  data-testid="want-amount-input"
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
                />
              </div>
              <Button
                data-testid="save-want-expense-btn"
                onClick={handleAddExpense}
                style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
                className="w-full"
              >
                Ajouter
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {wantExpenses.length === 0 ? (
          <div className="text-center py-8" style={{ color: '#6B6A65' }}>
            Aucune dépense de loisir pour ce mois
          </div>
        ) : (
          wantExpenses.map((expense) => (
            <div
              key={expense.id}
              className="flex items-center justify-between p-3 rounded-lg"
              style={{ backgroundColor: '#F2EFE9' }}
              data-testid={`expense-${expense.id}`}
            >
              <div>
                <div style={{ color: '#2A2A2A', fontWeight: 500 }}>{expense.category_name}</div>
                <div className="mono-font text-sm" style={{ color: '#6B6A65' }}>
                  {new Date(expense.date).toLocaleDateString('fr-FR')}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="mono-font font-medium" style={{ color: '#2A2A2A' }}>
                  {expense.amount.toFixed(2)} €
                </div>
                <Button
                  data-testid={`delete-expense-${expense.id}`}
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDeleteExpense(expense.id)}
                  style={{ color: '#B91C1C' }}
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

export default ExpenseList;
