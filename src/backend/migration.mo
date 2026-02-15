import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Nat "mo:core/Nat";
import Time "mo:core/Time";

module {
  type OldWithdrawalMethod = { #esewa; #imepay };

  type OldWithdrawalRequest = {
    method : OldWithdrawalMethod;
    destinationAccount : Text;
    amount : Nat;
    status : { #pending; #approved; #rejected; #paid };
    timestamp : Time.Time;
    rejectionReason : ?Text;
  };

  type OldActor = {
    withdrawalRequests : Map.Map<Principal, List.List<OldWithdrawalRequest>>;
  };

  type NewWithdrawalRequest = {
    method : { #esewa };
    destinationAccount : Text;
    amount : Nat;
    status : { #pending; #approved; #rejected; #paid; #failed };
    timestamp : Time.Time;
    rejectionReason : ?Text;
    esewaPayoutAttempt : ?{
      requestTimestamp : Time.Time;
      responseTimestamp : ?Time.Time;
      responseStatus : ?Text;
    };
  };

  type NewActor = {
    withdrawalRequests : Map.Map<Principal, List.List<NewWithdrawalRequest>>;
  };

  public func run(old : OldActor) : NewActor {
    let newWithdrawalRequests = old.withdrawalRequests.map<Principal, List.List<OldWithdrawalRequest>, List.List<NewWithdrawalRequest>>(
      func(_user, oldRequests) {
        oldRequests.map<OldWithdrawalRequest, NewWithdrawalRequest>(
          func(oldRequest) {
            {
              method = switch (oldRequest.method) {
                case (#esewa) { #esewa };
                case (#imepay) { #esewa };
              };
              destinationAccount = oldRequest.destinationAccount;
              amount = oldRequest.amount;
              status = oldRequest.status;
              timestamp = oldRequest.timestamp;
              rejectionReason = oldRequest.rejectionReason;
              esewaPayoutAttempt = null;
            };
          }
        );
      }
    );
    { withdrawalRequests = newWithdrawalRequests };
  };
};
