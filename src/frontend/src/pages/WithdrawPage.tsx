import { useState } from 'react';
import AppShell from '../components/layout/AppShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGetMyBalance } from '../hooks/useGames';
import { useCreateWithdrawalRequest } from '../hooks/useWithdrawals';
import { ArrowDownToLine, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { WithdrawalMethod } from '../backend';

export default function WithdrawPage() {
  const { data: balance } = useGetMyBalance();
  const createWithdrawal = useCreateWithdrawalRequest();

  const [destination, setDestination] = useState('');
  const [amount, setAmount] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!destination.trim()) {
      toast.error('Please enter your eSewa account ID');
      return;
    }

    const amountNum = parseInt(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error('Please enter a valid amount greater than 0');
      return;
    }

    const currentBalance = balance ? Number(balance) : 0;
    if (amountNum > currentBalance) {
      toast.error('Insufficient balance', {
        description: `You only have ${currentBalance} coins available`,
      });
      return;
    }

    try {
      await createWithdrawal.mutateAsync({
        method: WithdrawalMethod.esewa,
        destinationAccount: destination.trim(),
        amount: BigInt(amountNum),
      });

      toast.success('Withdrawal request created!', {
        description: 'Your request is pending admin approval',
      });

      setDestination('');
      setAmount('');
    } catch (error: any) {
      toast.error('Failed to create withdrawal request', {
        description: error.message || 'Please try again',
      });
    }
  };

  const currentBalance = balance ? Number(balance) : 0;

  return (
    <AppShell
      title="Withdraw Funds"
      description="Request a withdrawal to your eSewa account"
    >
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Create Withdrawal Request</CardTitle>
            <CardDescription>
              Your available balance: <strong>{currentBalance} coins</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="method">Withdrawal Method</Label>
                <Input
                  id="method"
                  value="eSewa"
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  All withdrawals are processed via eSewa
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="destination">eSewa Account ID</Label>
                <Input
                  id="destination"
                  placeholder="Enter your eSewa account ID"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  disabled={createWithdrawal.isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount (coins)</Label>
                <Input
                  id="amount"
                  type="number"
                  min="1"
                  max={currentBalance}
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={createWithdrawal.isPending}
                />
              </div>

              <div className="bg-muted/30 p-4 rounded-lg flex gap-3">
                <AlertCircle className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium mb-1">Important:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Withdrawal requests require admin approval</li>
                    <li>Payout completion is targeted within 5 minutes after approval</li>
                    <li>The amount will be deducted from your balance immediately</li>
                    <li>If rejected, the amount will be refunded to your balance</li>
                  </ul>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={createWithdrawal.isPending || currentBalance === 0}
              >
                {createWithdrawal.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Request...
                  </>
                ) : (
                  <>
                    <ArrowDownToLine className="mr-2 h-4 w-4" />
                    Request Withdrawal
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
