import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Settings as SettingsIcon, Bell, Shield, Database } from "lucide-react";

export default function Settings() {
  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold font-display text-foreground">
            Configurações do Sistema
          </h1>
          <p className="mt-1 text-muted-foreground">
            Gerencie limites, notificações e controles de acesso
          </p>
        </div>

        {/* Audit Rules Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <SettingsIcon className="h-5 w-5 text-primary" />
              <CardTitle>Configuração de Limites</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="daily-limit">Limite Diário (R$)</Label>
                <Input id="daily-limit" type="number" defaultValue="5000" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="monthly-limit">Limite Mensal (R$)</Label>
                <Input id="monthly-limit" type="number" defaultValue="20000" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Permitir Saques em Dinheiro</Label>
                <p className="text-sm text-muted-foreground">
                  Desabilitar para bloquear operações de saque
                </p>
              </div>
              <Switch />
            </div>
            <Button>Salvar Alterações</Button>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-accent" />
              <CardTitle>Notificações</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Alertas em Tempo Real</Label>
                <p className="text-sm text-muted-foreground">
                  Receba notificações instantâneas de alertas críticos
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Relatório Mensal Automático</Label>
                <p className="text-sm text-muted-foreground">
                  Envio automático de relatório no início de cada mês
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Notificações por Email</Label>
                <p className="text-sm text-muted-foreground">
                  Receber cópia dos alertas por email
                </p>
              </div>
              <Switch />
            </div>
          </CardContent>
        </Card>

        {/* Access Control */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-success" />
              <CardTitle>Controle de Acesso</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <div className="font-medium text-foreground">Auditor Principal</div>
                  <p className="text-sm text-muted-foreground">Acesso total ao sistema</p>
                </div>
                <Badge className="bg-success text-success-foreground">Ativo</Badge>
              </div>
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <div className="font-medium text-foreground">RH - Gestão de Pessoas</div>
                  <p className="text-sm text-muted-foreground">Visualização de alertas</p>
                </div>
                <Badge className="bg-success text-success-foreground">Ativo</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-foreground">Comitê de Auditoria</div>
                  <p className="text-sm text-muted-foreground">Relatórios executivos</p>
                </div>
                <Badge className="bg-success text-success-foreground">Ativo</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Database Connection */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-accent" />
              <CardTitle>Conexão com Banco de Dados</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="rounded-lg bg-muted p-4">
                <div className="grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Host:</span>
                    <span className="font-mono text-foreground">localhost:5432</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Database:</span>
                    <span className="font-mono text-foreground">auditsis</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Schema:</span>
                    <span className="font-mono text-foreground">transparencia</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <Badge className="bg-success text-success-foreground">Conectado</Badge>
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Para conectar ao banco de dados real, será necessário habilitar o Lovable Cloud
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
