import { useState } from 'react';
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
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  useGetAllWithdrawalRequestsAdmin,
  useUpdateWithdrawalRequestStatus,
  useApproveAndInitiateEsewaPayout,
} from '../hooks/useAdminWithdrawals';
import { Loader2, Eye, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { formatTimestamp } from '../utils/masking';
import { toast } from 'sonner';
import { WithdrawalRequest, WithdrawalStatus } from '../backend';
import { Principal } from '@icp-sdk/core/principal';

export default function AdminWithdrawalsPage() {
  const { data: allWithdrawals, isLoading } = useGetAllWithdrawalRequestsAdmin();
  const updateStatus = useUpdateWithdrawalRequestStatus();
  const approvePayout = useApproveAndInitiateEsewaPayout();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<{
    user: Principal;
    withdrawal: WithdrawalRequest;
    index: number;
  } | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'paid' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const flatWithdrawals =
    allWithdrawals?.flatMap(([user, withdrawals]) =>
      withdrawals.map((w, idx) => ({ user, withdrawal: w, index: idx }))
    ) || [];

  const filteredWithdrawals =
    statusFilter === 'all'
      ? flatWithdrawals
      : flatWithdrawals.filter((w) => w.withdrawal.status === statusFilter);

  const handleApprove = async () => {
    if (!selectedWithdrawal) return;

    try {
      // First update status to approved
      await updateStatus.mutateAsync({
        user: selectedWithdrawal.user,
        requestIndex: BigInt(selectedWithdrawal.index),
        newStatus: WithdrawalStatus.approved,
        rejectionReason: null,
      });

      // Then initiate payout
      await approvePayout.mutateAsync({
        user: selectedWithdrawal.user,
        requestIndex: BigInt(selectedWithdrawal.index),
      });

      toast.success('Withdrawal approved and payout initiated', {
        description: 'eSewa payout is being processed (targeted within 5 minutes)',
      });
      setSelectedWithdrawal(null);
      setActionType(null);
    } catch (error: any) {
      toast.error('Failed to approve withdrawal', {
        description: error.message || 'Please try again',
      });
    }
  };

  const handleReject = async () => {
    if (!selectedWithdrawal) return;

    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      await updateStatus.mutateAsync({
        user: selectedWithdrawal.user,
        requestIndex: BigInt(selectedWithdrawal.index),
        newStatus: WithdrawalStatus.rejected,
        rejectionReason: rejectionReason.trim(),
      });

      toast.success('Withdrawal rejected');
      setSelectedWithdrawal(null);
      setActionType(null);
      setRejectionReason('');
    } catch (error: any) {
      toast.error('Failed to reject withdrawal', {
        description: error.message || 'Please try again',
      });
    }
  };

  const handleMarkPaid = async () => {
    if (!selectedWithdrawal) return;

    try {
      await updateStatus.mutateAsync({
        user: selectedWithdrawal.user,
        requestIndex: BigInt(selectedWithdrawal.index),
        newStatus: WithdrawalStatus.paid,
        rejectionReason: null,
      });

      toast.success('Withdrawal marked as paid');
      setSelectedWithdrawal(null);
      setActionType(null);
    } catch (error: any) {
      toast.error('Failed to mark as paid', {
        description: error.message || 'Please try again',
      });
    }
  };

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

  const getPayoutStatus = (withdrawal: WithdrawalRequest) => {
    if (!withdrawal.esewaPayoutAttempt) return null;

    const { requestTimestamp, responseTimestamp, responseStatus } = withdrawal.esewaPayoutAttempt;

    if (withdrawal.status === 'paid') {
      return { label: 'Payout succeeded', variant: 'success' as const };
    }

    if (withdrawal.status === 'failed') {
      return { label: 'Payout failed', variant: 'error' as const };
    }

    if (withdrawal.status === 'approved' && !responseTimestamp) {
      return { label: 'Payout in progress', variant: 'pending' as const };
    }

    return null;
  };

  return (
    <AppShell
      title="Admin: Manage Withdrawals"
      description="Review and process eSewa withdrawal requests. Payouts are targeted within 5 minutes after approval."
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Withdrawal Requests</CardTitle>
              <CardDescription>
                {filteredWithdrawals.length} request(s) found
              </CardDescription>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredWithdrawals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No withdrawal requests found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWithdrawals.map((item, idx) => {
                    const payoutStatus = getPayoutStatus(item.withdrawal);
                    return (
                      <TableRow key={idx}>
                        <TableCell className="font-mono text-xs">
                          {item.user.toString().slice(0, 8)}...
                        </TableCell>
                        <TableCell className="capitalize">eSewa</TableCell>
                        <TableCell className="font-mono text-sm">
                          {item.withdrawal.destinationAccount}
                        </TableCell>
                        <TableCell className="font-mono">
                          {item.withdrawal.amount.toString()}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <Badge variant={getStatusVariant(item.withdrawal.status)}>
                              {item.withdrawal.status}
                            </Badge>
                            {payoutStatus && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                {payoutStatus.variant === 'pending' && <Clock className="h-3 w-3" />}
                                {payoutStatus.variant === 'success' && <CheckCircle className="h-3 w-3 text-primary" />}
                                {payoutStatus.variant === 'error' && <AlertCircle className="h-3 w-3 text-destructive" />}
                                <span>{payoutStatus.label}</span>
                              </div>
                            )}
                            {item.withdrawal.esewaPayoutAttempt?.responseStatus && (
                              <p className="text-xs text-muted-foreground">
                                {item.withdrawal.esewaPayoutAttempt.responseStatus}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {formatTimestamp(item.withdrawal.timestamp)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedWithdrawal(item);
                                setActionType(null);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {item.withdrawal.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setSelectedWithdrawal(item);
                                    setActionType('approve');
                                  }}
                                >
                                  <CheckCircle className="h-4 w-4 text-primary" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setSelectedWithdrawal(item);
                                    setActionType('reject');
                                  }}
                                >
                                  <XCircle className="h-4 w-4 text-destructive" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details/Action Dialog */}
      <Dialog
        open={!!selectedWithdrawal}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedWithdrawal(null);
            setActionType(null);
            setRejectionReason('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' && 'Approve Withdrawal'}
              {actionType === 'reject' && 'Reject Withdrawal'}
              {actionType === 'paid' && 'Mark as Paid'}
              {!actionType && 'Withdrawal Details'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve' &&
                'This will approve the withdrawal and initiate the eSewa payout (targeted within 5 minutes).'}
              {actionType === 'reject' && 'Provide a reason for rejecting this withdrawal request.'}
              {actionType === 'paid' && 'Manually mark this withdrawal as paid.'}
              {!actionType && 'View withdrawal request details'}
            </DialogDescription>
          </DialogHeader>

          {selectedWithdrawal && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-muted-foreground">User</Label>
                  <p className="font-mono text-xs mt-1">
                    {selectedWithdrawal.user.toString()}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Method</Label>
                  <p className="mt-1">eSewa</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Destination</Label>
                  <p className="font-mono mt-1">
                    {selectedWithdrawal.withdrawal.destinationAccount}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Amount</Label>
                  <p className="font-mono mt-1">
                    {selectedWithdrawal.withdrawal.amount.toString()} coins
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <div className="mt-1">
                    <Badge variant={getStatusVariant(selectedWithdrawal.withdrawal.status)}>
                      {selectedWithdrawal.withdrawal.status}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Date</Label>
                  <p className="text-xs mt-1">
                    {formatTimestamp(selectedWithdrawal.withdrawal.timestamp)}
                  </p>
                </div>
              </div>

              {selectedWithdrawal.withdrawal.esewaPayoutAttempt && (
                <div className="border-t pt-4 space-y-2">
                  <Label className="text-muted-foreground">Payout Details</Label>
                  <div className="text-sm space-y-1">
                    <p>
                      <span className="text-muted-foreground">Request Time:</span>{' '}
                      {formatTimestamp(selectedWithdrawal.withdrawal.esewaPayoutAttempt.requestTimestamp)}
                    </p>
                    {selectedWithdrawal.withdrawal.esewaPayoutAttempt.responseTimestamp && (
                      <p>
                        <span className="text-muted-foreground">Response Time:</span>{' '}
                        {formatTimestamp(selectedWithdrawal.withdrawal.esewaPayoutAttempt.responseTimestamp)}
                      </p>
                    )}
                    {selectedWithdrawal.withdrawal.esewaPayoutAttempt.responseStatus && (
                      <p>
                        <span className="text-muted-foreground">Status:</span>{' '}
                        {selectedWithdrawal.withdrawal.esewaPayoutAttempt.responseStatus}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {selectedWithdrawal.withdrawal.rejectionReason && (
                <div className="border-t pt-4">
                  <Label className="text-muted-foreground">Rejection Reason</Label>
                  <p className="text-sm mt-1">{selectedWithdrawal.withdrawal.rejectionReason}</p>
                </div>
              )}

              {actionType === 'reject' && (
                <div className="space-y-2">
                  <Label htmlFor="reason">Rejection Reason *</Label>
                  <Textarea
                    id="reason"
                    placeholder="Enter reason for rejection..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    rows={3}
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {!actionType && selectedWithdrawal?.withdrawal.status === 'pending' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setActionType('reject')}
                >
                  Reject
                </Button>
                <Button onClick={() => setActionType('approve')}>
                  Approve & Initiate Payout
                </Button>
              </>
            )}

            {actionType === 'approve' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setActionType(null)}
                  disabled={updateStatus.isPending || approvePayout.isPending}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleApprove}
                  disabled={updateStatus.isPending || approvePayout.isPending}
                >
                  {updateStatus.isPending || approvePayout.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Confirm Approval'
                  )}
                </Button>
              </>
            )}

            {actionType === 'reject' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setActionType(null);
                    setRejectionReason('');
                  }}
                  disabled={updateStatus.isPending}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleReject}
                  disabled={updateStatus.isPending}
                >
                  {updateStatus.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Rejecting...
                    </>
                  ) : (
                    'Confirm Rejection'
                  )}
                </Button>
              </>
            )}

            {actionType === 'paid' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setActionType(null)}
                  disabled={updateStatus.isPending}
                >
                  Cancel
                </Button>
                <Button onClick={handleMarkPaid} disabled={updateStatus.isPending}>
                  {updateStatus.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Confirm'
                  )}
                </Button>
              </>
            )}

            {!actionType && (
              <Button variant="outline" onClick={() => setSelectedWithdrawal(null)}>
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
