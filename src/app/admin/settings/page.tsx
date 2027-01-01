import { ThemeSettings } from "@/components/account/theme-settings";

export default function AdminSettingsPage() {
  return (
    <ThemeSettings
      title="Configuración"
      description="Por ahora solo el aspecto. El tema se guarda en este dispositivo y aplica a la tienda y al panel."
    />
  );
}
