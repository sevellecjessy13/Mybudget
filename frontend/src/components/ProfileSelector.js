import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import CircularSlider from "@/components/CircularSlider";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProfileSelector = ({ profiles, currentProfile, onProfileChange, onProfilesChanged }) => {
  const [customDialogOpen, setCustomDialogOpen] = useState(false);
  const [savingsPercent, setSavingsPercent] = useState(20);

  const customProfile = profiles.find(p => p.name === "Personnalisé");
  const activeProfile = profiles.find(p => p.name === currentProfile);

  useEffect(() => {
    if (customProfile) {
      setSavingsPercent(customProfile.savings_percent);
    }
  }, [customProfile]);

  const handleProfileClick = (profileName) => {
    onProfileChange(profileName);
  };

  const handleOpenCustomDialog = (e) => {
    e.stopPropagation();
    setCustomDialogOpen(true);
  };

  const handleSaveCustomProfile = async () => {
    try {
      await axios.put(`${API}/profiles/personnalise`, {
        savings_percent: savingsPercent
      });
      toast.success("Profil personnalisé mis à jour");
      setCustomDialogOpen(false);
      onProfilesChanged();
      onProfileChange("Personnalisé");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const customWants = 100 - 50 - savingsPercent;

  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="profile-selector"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="text-xs uppercase tracking-wider font-medium" style={{ color: '#6B6A65' }}>
          Profil Budgétaire
        </div>
        {activeProfile && (
          <div className="flex items-center gap-2 text-sm">
            <span className="mono-font" style={{ color: '#D97757' }}>{activeProfile.needs_percent}%</span>
            <span style={{ color: '#6B6A65' }}>·</span>
            <span className="mono-font" style={{ color: '#E2C391' }}>{activeProfile.wants_percent}%</span>
            <span style={{ color: '#6B6A65' }}>·</span>
            <span className="mono-font" style={{ color: '#2C5E4E' }}>{activeProfile.savings_percent}%</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {profiles.map((profile) => {
          const isActive = profile.name === currentProfile;
          const isCustom = profile.name === "Personnalisé";
          return (
            <div key={profile.name} className="relative">
              <button
                data-testid={`profile-${profile.name.toLowerCase().replace('ê', 'e').replace('é', 'e')}-btn`}
                onClick={() => handleProfileClick(profile.name)}
                className="w-full rounded-lg px-3 py-3 transition-all text-left hover:opacity-90"
                style={{
                  backgroundColor: isActive ? '#2C5E4E' : '#F2EFE9',
                  color: isActive ? '#FFFFFF' : '#2A2A2A',
                  border: isActive ? 'none' : '1px solid #E5E0D8'
                }}
              >
                <div className="font-medium text-sm pr-6">{profile.name}</div>
                <div className="text-xs mono-font opacity-80 mt-1">
                  {profile.needs_percent}/{profile.wants_percent}/{profile.savings_percent}
                </div>
              </button>
              {isCustom && (
                <button
                  type="button"
                  data-testid="customize-personnalise-btn"
                  onClick={handleOpenCustomDialog}
                  className="absolute top-2 right-2 p-1 rounded hover:bg-black/10 transition-colors"
                  style={{ color: isActive ? '#FFFFFF' : '#6B6A65' }}
                  aria-label="Configurer profil personnalisé"
                >
                  <Settings2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Objectifs en évidence */}
      {activeProfile && (
        <div className="mt-4 pt-4 border-t grid grid-cols-3 gap-2" style={{ borderColor: '#E5E0D8' }}>
          <div className="text-center">
            <div className="text-xs uppercase tracking-wider" style={{ color: '#6B6A65' }}>Besoins</div>
            <div className="mono-font text-lg font-medium mt-1" style={{ color: '#D97757' }}>
              {activeProfile.needs_percent}%
            </div>
          </div>
          <div className="text-center">
            <div className="text-xs uppercase tracking-wider" style={{ color: '#6B6A65' }}>Loisirs</div>
            <div className="mono-font text-lg font-medium mt-1" style={{ color: '#E2C391' }}>
              {activeProfile.wants_percent}%
            </div>
          </div>
          <div className="text-center">
            <div className="text-xs uppercase tracking-wider" style={{ color: '#6B6A65' }}>Épargne</div>
            <div className="mono-font text-lg font-medium mt-1" style={{ color: '#2C5E4E' }}>
              {activeProfile.savings_percent}%
            </div>
          </div>
        </div>
      )}

      {/* Custom Profile Dialog */}
      <Dialog open={customDialogOpen} onOpenChange={setCustomDialogOpen}>
        <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8', maxWidth: '420px' }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#2A2A2A' }}>Profil Personnalisé</DialogTitle>
            <DialogDescription style={{ color: '#6B6A65' }}>
              Réglez votre pourcentage d'épargne souhaité avec le curseur circulaire.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="text-sm text-center" style={{ color: '#6B6A65' }}>
              Les besoins restent à 50%, les loisirs s'ajustent automatiquement.
            </div>
            
            <div className="flex justify-center">
              <CircularSlider
                value={savingsPercent}
                onChange={setSavingsPercent}
                min={0}
                max={45}
                size={220}
                label="Épargne"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-4 border-t" style={{ borderColor: '#E5E0D8' }}>
              <div className="text-center p-3 rounded-lg" style={{ backgroundColor: '#FEF3F0' }}>
                <div className="text-xs uppercase tracking-wider" style={{ color: '#6B6A65' }}>Besoins</div>
                <div className="mono-font text-lg font-medium mt-1" style={{ color: '#D97757' }}>50%</div>
              </div>
              <div className="text-center p-3 rounded-lg" style={{ backgroundColor: '#FAF6EC' }}>
                <div className="text-xs uppercase tracking-wider" style={{ color: '#6B6A65' }}>Loisirs</div>
                <div className="mono-font text-lg font-medium mt-1" style={{ color: '#E2C391' }} data-testid="custom-wants-display">
                  {customWants}%
                </div>
              </div>
              <div className="text-center p-3 rounded-lg" style={{ backgroundColor: '#F0F4F2' }}>
                <div className="text-xs uppercase tracking-wider" style={{ color: '#6B6A65' }}>Épargne</div>
                <div className="mono-font text-lg font-medium mt-1" style={{ color: '#2C5E4E' }} data-testid="custom-savings-display">
                  {savingsPercent}%
                </div>
              </div>
            </div>

            <Button
              data-testid="save-custom-profile-btn"
              onClick={handleSaveCustomProfile}
              style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
              className="w-full"
            >
              Appliquer le profil personnalisé
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProfileSelector;
