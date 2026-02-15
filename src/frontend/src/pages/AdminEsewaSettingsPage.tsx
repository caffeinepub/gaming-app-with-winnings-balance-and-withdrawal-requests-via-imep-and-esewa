import { useState, useEffect } from 'react';
import AppShell from '../components/layout/AppShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGetEsewaConfig, useSaveEsewaConfig } from '../hooks/useEsewaConfig';
import { Loader2, Save, CheckCircle2, Settings } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminEsewaSettingsPage() {
  const { data: config, isLoading } = useGetEsewaConfig();
  const saveConfig = useSaveEsewaConfig();

  const [merchantId, setMerchantId] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [apiEndpoint, setApiEndpoint] = useState('');

  useEffect(() => {
    if (config) {
      setMerchantId(config.merchantId);
      setUsername(config.username);
      setPassword(config.password);
      setApiEndpoint(config.apiEndpoint);
    }
  }, [config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!merchantId.trim() || !username.trim() || !password.trim() || !apiEndpoint.trim()) {
      toast.error('All fields are required');
      return;
    }

    try {
      await saveConfig.mutateAsync({
        merchantId: merchantId.trim(),
        username: username.trim(),
        password: password.trim(),
        apiEndpoint: apiEndpoint.trim(),
      });

      toast.success('eSewa configuration saved successfully', {
        description: 'Payout functionality is now configured',
      });
    } catch (error: any) {
      toast.error('Failed to save configuration', {
        description: error.message || 'Please try again',
      });
    }
  };

  return (
    <AppShell
      title="Admin: eSewa Settings"
      description="Configure eSewa merchant payout API credentials"
    >
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
              <CardTitle>eSewa Merchant Configuration</CardTitle>
            </div>
            <CardDescription>
              Configure your eSewa merchant payout API credentials to enable automatic withdrawals
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="merchantId">Merchant ID *</Label>
                  <Input
                    id="merchantId"
                    placeholder="Enter your eSewa merchant ID"
                    value={merchantId}
                    onChange={(e) => setMerchantId(e.target.value)}
                    disabled={saveConfig.isPending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="username">API Username *</Label>
                  <Input
                    id="username"
                    placeholder="Enter your eSewa API username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={saveConfig.isPending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">API Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your eSewa API password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={saveConfig.isPending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apiEndpoint">API Endpoint *</Label>
                  <Input
                    id="apiEndpoint"
                    placeholder="https://api.esewa.com.np/payout/v1"
                    value={apiEndpoint}
                    onChange={(e) => setApiEndpoint(e.target.value)}
                    disabled={saveConfig.isPending}
                  />
                  <p className="text-xs text-muted-foreground">
                    The full URL for the eSewa payout API endpoint
                  </p>
                </div>

                <div className="bg-muted/30 p-4 rounded-lg space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Security Notice</p>
                      <p className="text-muted-foreground text-xs mt-1">
                        These credentials are stored securely and only accessible to admin users.
                        Never share your API credentials with anyone.
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={saveConfig.isPending}
                >
                  {saveConfig.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving Configuration...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Configuration
                    </>
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
