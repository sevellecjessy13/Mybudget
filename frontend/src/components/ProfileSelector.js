import { Button } from "@/components/ui/button";

const ProfileSelector = ({ profiles, currentProfile, onProfileChange }) => {
  return (
    <div
      className="p-6 rounded-xl border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}
      data-testid="profile-selector"
    >
      <div className="text-xs uppercase tracking-wider font-medium mb-4" style={{ color: '#6B6A65' }}>
        Profil Budgétaire
      </div>
      <div className="flex flex-wrap gap-3">
        {profiles.map((profile) => {
          const isActive = profile.name === currentProfile;
          return (
            <Button
              key={profile.name}
              data-testid={`profile-${profile.name.toLowerCase()}-btn`}
              onClick={() => onProfileChange(profile.name)}
              style={{
                backgroundColor: isActive ? '#2C5E4E' : '#F2EFE9',
                color: isActive ? '#FFFFFF' : '#2A2A2A',
                border: isActive ? 'none' : '1px solid #E5E0D8'
              }}
              className="rounded-md px-4 py-2 hover:opacity-80 transition-opacity"
            >
              <div className="text-sm font-medium">{profile.name}</div>
              <div className="text-xs opacity-80 ml-2">
                {profile.needs_percent}/{profile.wants_percent}/{profile.savings_percent}
              </div>
            </Button>
          );
        })}
      </div>
    </div>
  );
};

export default ProfileSelector;
