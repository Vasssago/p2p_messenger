interface SettingsPanelProps {
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  debugMode: boolean;
  bandwidthLimitKbps: number | null;
  dbUsageBytes: number;
  onToggleNotifications: (enabled: boolean) => void;
  onToggleSound: (enabled: boolean) => void;
  onSetDebugMode: (enabled: boolean) => void;
  onSetBandwidthLimit: (limitKbps: number | null) => void;
}

function toMegabytes(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

export function SettingsPanel(props: SettingsPanelProps): JSX.Element {
  return (
    <section className="settings-panel">
      <h2>Настройки</h2>
      <p className="settings-subtitle">Только темная тема, локальное хранение, P2P-сеть</p>

      <div className="settings-grid">
        <label className="switch-row">
          <span>Системные уведомления</span>
          <input
            type="checkbox"
            checked={props.notificationsEnabled}
            onChange={(event) => props.onToggleNotifications(event.target.checked)}
          />
        </label>

        <label className="switch-row">
          <span>Звуковые уведомления</span>
          <input
            type="checkbox"
            checked={props.soundEnabled}
            onChange={(event) => props.onToggleSound(event.target.checked)}
          />
        </label>

        <label className="switch-row">
          <span>Debug режим</span>
          <input
            type="checkbox"
            checked={props.debugMode}
            onChange={(event) => props.onSetDebugMode(event.target.checked)}
          />
        </label>

        <label className="switch-row stretch">
          <span>Ограничение скорости (Kbps)</span>
          <input
            className="text-input"
            type="number"
            min={0}
            step={64}
            value={props.bandwidthLimitKbps ?? ""}
            placeholder="Без ограничения"
            onChange={(event) => {
              const numericValue = Number(event.target.value);
              if (!event.target.value) {
                props.onSetBandwidthLimit(null);
                return;
              }

              props.onSetBandwidthLimit(Number.isFinite(numericValue) ? numericValue : null);
            }}
          />
        </label>
      </div>

      <div className="settings-info">
        <div>Тема: dark</div>
        <div>Использование IndexedDB: {toMegabytes(props.dbUsageBytes)} MB</div>
      </div>
    </section>
  );
}
