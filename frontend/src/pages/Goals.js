import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Plus, Target, Trash2, Edit2, Calendar, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Goals = () => {
  const [goals, setGoals] = useState([]);
  const [totalSavings, setTotalSavings] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [goalsRes, totalRes] = await Promise.all([
        axios.get(`${API}/savings-goals`),
        axios.get(`${API}/budgets/total-actual-savings`),
      ]);
      setGoals(goalsRes.data);
      setTotalSavings(totalRes.data.total_actual_savings);
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName("");
    setTargetAmount("");
    setCurrentAmount("");
    setDeadline("");
    setEditingGoal(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleOpenEdit = (goal) => {
    setEditingGoal(goal);
    setName(goal.name);
    setTargetAmount(goal.target_amount.toString());
    setCurrentAmount(goal.current_amount.toString());
    setDeadline(goal.deadline || "");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !targetAmount) {
      toast.error("Veuillez remplir le nom et le montant cible");
      return;
    }

    const payload = {
      name,
      target_amount: parseFloat(targetAmount),
      current_amount: parseFloat(currentAmount) || 0,
      deadline: deadline || null,
    };

    try {
      if (editingGoal) {
        await axios.put(`${API}/savings-goals/${editingGoal.id}`, payload);
        toast.success("Objectif mis à jour");
      } else {
        await axios.post(`${API}/savings-goals`, payload);
        toast.success("Objectif créé");
      }
      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'enregistrement");
    }
  };

  const handleDelete = async (goalId) => {
    try {
      await axios.delete(`${API}/savings-goals/${goalId}`);
      toast.success("Objectif supprimé");
      loadData();
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleQuickAdd = async (goal, amount) => {
    const newCurrent = goal.current_amount + amount;
    try {
      await axios.put(`${API}/savings-goals/${goal.id}`, {
        current_amount: newCurrent
      });
      toast.success(`+${amount} € ajouté à ${goal.name}`);
      loadData();
    } catch (error) {
      console.error(error);
      toast.error("Erreur");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div style={{ color: '#6B6A65' }}>Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="border-b" style={{ borderColor: '#E5E0D8', backgroundColor: '#FFFFFF' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Target className="h-8 w-8" style={{ color: '#2C5E4E' }} />
                <h1 className="text-4xl tracking-tight font-medium" style={{ color: '#2A2A2A' }}>
                  Objectifs d'Épargne
                </h1>
              </div>
              <p style={{ color: '#6B6A65' }}>
                Définissez vos projets et suivez votre progression
              </p>
            </div>
            <Button
              data-testid="add-goal-btn"
              onClick={handleOpenAdd}
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
              size="lg"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nouvel objectif
            </Button>
          </div>

          {/* Total savings overview */}
          <div
            className="mt-6 p-6 rounded-xl"
            style={{ backgroundColor: '#F0F4F2', border: '1px solid #2C5E4E' }}
            data-testid="total-savings-overview"
          >
            <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
              Épargne totale disponible
            </div>
            <div className="mono-font text-3xl font-medium mt-2" style={{ color: '#2C5E4E' }}>
              {totalSavings.toFixed(2)} €
            </div>
            <div className="text-sm mt-1" style={{ color: '#6B6A65' }}>
              Somme de toutes vos épargnes réelles mensuelles
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {goals.length === 0 ? (
          <div
            className="p-12 rounded-xl border text-center"
            style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
            data-testid="empty-goals"
          >
            <Target className="h-12 w-12 mx-auto mb-4" style={{ color: '#6B6A65' }} />
            <div className="text-xl font-medium mb-2" style={{ color: '#2A2A2A' }}>
              Aucun objectif pour le moment
            </div>
            <div className="text-sm mb-6" style={{ color: '#6B6A65' }}>
              Créez votre premier objectif d'épargne pour des vacances, un événement, ou un projet
            </div>
            <Button
              data-testid="add-first-goal-btn"
              onClick={handleOpenAdd}
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Créer un objectif
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {goals.map((goal) => {
              const progress = goal.target_amount > 0 ? (goal.current_amount / goal.target_amount) * 100 : 0;
              const remaining = goal.target_amount - goal.current_amount;
              const completed = progress >= 100;
              
              return (
                <div
                  key={goal.id}
                  className="p-6 rounded-xl border"
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderColor: completed ? '#2C5E4E' : '#E5E0D8',
                    borderWidth: completed ? '2px' : '1px'
                  }}
                  data-testid={`goal-${goal.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-medium" style={{ color: '#2A2A2A' }}>
                          {goal.name}
                        </h3>
                        {completed && <Check className="h-5 w-5" style={{ color: '#2C5E4E' }} />}
                      </div>
                      {goal.deadline && (
                        <div className="flex items-center gap-1 text-xs mt-1" style={{ color: '#6B6A65' }}>
                          <Calendar className="h-3 w-3" />
                          {new Date(goal.deadline).toLocaleDateString('fr-FR')}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        data-testid={`edit-goal-${goal.id}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenEdit(goal)}
                        style={{ color: '#2C5E4E' }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        data-testid={`delete-goal-${goal.id}`}
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(goal.id)}
                        style={{ color: '#B91C1C' }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mb-4">
                    <div className="flex items-end justify-between mb-2">
                      <div>
                        <div className="mono-font text-2xl font-medium" style={{ color: '#2A2A2A' }}>
                          {goal.current_amount.toFixed(2)} €
                        </div>
                        <div className="text-xs" style={{ color: '#6B6A65' }}>
                          sur {goal.target_amount.toFixed(2)} €
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="mono-font text-lg font-medium" style={{ color: completed ? '#2C5E4E' : '#2A2A2A' }}>
                          {Math.min(progress, 100).toFixed(0)}%
                        </div>
                        {!completed && (
                          <div className="text-xs" style={{ color: '#6B6A65' }}>
                            -{remaining.toFixed(2)} €
                          </div>
                        )}
                      </div>
                    </div>
                    <div
                      className="h-3 rounded-full overflow-hidden"
                      style={{ backgroundColor: '#F2EFE9' }}
                    >
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${Math.min(progress, 100)}%`,
                          backgroundColor: completed ? '#2C5E4E' : '#2C5E4E',
                        }}
                      />
                    </div>
                  </div>

                  {/* Quick add buttons */}
                  {!completed && (
                    <div className="flex gap-2 flex-wrap">
                      {[10, 50, 100, 500].map(amount => (
                        <Button
                          key={amount}
                          data-testid={`quick-add-${amount}-${goal.id}`}
                          size="sm"
                          variant="outline"
                          onClick={() => handleQuickAdd(goal, amount)}
                          style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A', borderColor: '#E5E0D8' }}
                          className="text-xs"
                        >
                          +{amount}€
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#2A2A2A' }}>
              {editingGoal ? 'Modifier l\'objectif' : 'Nouvel objectif'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="goal-name" style={{ color: '#2A2A2A' }}>Nom de l'objectif</Label>
              <Input
                id="goal-name"
                data-testid="goal-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Vacances en Italie"
                style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
              />
            </div>
            <div>
              <Label htmlFor="goal-target" style={{ color: '#2A2A2A' }}>Montant à atteindre (€)</Label>
              <Input
                id="goal-target"
                data-testid="goal-target-input"
                type="number"
                step="0.01"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="2000.00"
                style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
              />
            </div>
            <div>
              <Label htmlFor="goal-current" style={{ color: '#2A2A2A' }}>Montant déjà épargné (€)</Label>
              <Input
                id="goal-current"
                data-testid="goal-current-input"
                type="number"
                step="0.01"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                placeholder="0.00"
                style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
              />
            </div>
            <div>
              <Label htmlFor="goal-deadline" style={{ color: '#2A2A2A' }}>Date limite (optionnel)</Label>
              <Input
                id="goal-deadline"
                data-testid="goal-deadline-input"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
              />
            </div>
            <Button
              data-testid="save-goal-btn"
              onClick={handleSave}
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
              className="w-full"
            >
              {editingGoal ? 'Mettre à jour' : 'Créer l\'objectif'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Goals;
