import AppShell from '../components/layout/AppShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useGetMyWithdrawalHistory } from '../hooks/useWithdrawals';
import { Loader2, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { formatTimestamp, maskDestination } from '../utils/masking';

export default function WithdrawalsPage() {
  const { data: withdrawals, isLoading } = useGetMyWithdrawalHistory();

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'paid':
        return 'default';
      case 'approved':
        return 'secondary';
      case 'pending':
        return 'secondary';
      case 'rejected':
      case 'failed':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle2 className="h-3 w-3" />;
      case 'approved':
        return <Clock className="h-3 w-3" />;
      case 'pending':
        return <Clock className="h-3 w-3" />;
      case 'rejected':
      case 'failed':
        return <XCircle className="h-3 w-3" />;
      default:
        return null;
    }
  };

  return (
    <AppShell
      title="My Withdrawals"
      description="View the status of your eSewa withdrawal requests"
    >
      <Card>
        <CardHeader>
          <CardTitle>Withdrawal History</CardTitle>
          <CardDescription>
            All your eSewa withdrawal requests and their statuses. Payouts are targeted within 5 minutes after approval.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !withdrawals || withdrawals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No withdrawal requests yet</p>
              <p className="text-sm mt-1">Create your first withdrawal request to see it here</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Method</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {withdrawals.map((withdrawal, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="capitalize">eSewa</TableCell>
                      <TableCell className="font-mono text-sm">
                        {maskDestination(withdrawal.destinationAccount)}
                      </TableCell>
                      <TableCell className="font-mono">{withdrawal.amount.toString()}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Badge variant={getStatusVariant(withdrawal.status)} className="gap-1">
                            {getStatusIcon(withdrawal.status)}
                            {withdrawal.status}
                          </Badge>
                          {withdrawal.status === 'rejected' && withdrawal.rejectionReason && (
                            <p className="text-xs text-muted-foreground">
                              {withdrawal.rejectionReason}
                            </p>
                          )}
                          {withdrawal.status === 'failed' && withdrawal.esewaPayoutAttempt?.responseStatus && (
                            <p className="text-xs text-muted-foreground">
                              {withdrawal.esewaPayoutAttempt.responseStatus}
                            </p>
                          )}
                          {withdrawal.status === 'approved' && withdrawal.esewaPayoutAttempt && (
                            <p className="text-xs text-muted-foreground">
                              Payout in progress...
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatTimestamp(withdrawal.timestamp)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
