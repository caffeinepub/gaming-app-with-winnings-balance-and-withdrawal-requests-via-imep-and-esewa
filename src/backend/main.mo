import Array "mo:core/Array";
import Map "mo:core/Map";
import Text "mo:core/Text";
import Nat32 "mo:core/Nat32";
import Int "mo:core/Int";
import Nat "mo:core/Nat";
import Runtime "mo:core/Runtime";
import Iter "mo:core/Iter";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import Order "mo:core/Order";
import List "mo:core/List";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import OutCall "http-outcalls/outcall";
import Migration "migration";

(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserProfile = {
    name : Text;
  };

  type TransactionStatus = { #pending; #success; #failed };
  type WithdrawalMethod = { #esewa };
  type WithdrawalStatus = { #pending; #approved; #rejected; #paid; #failed };
  type WithdrawalRequest = {
    method : WithdrawalMethod;
    destinationAccount : Text;
    amount : Nat;
    status : WithdrawalStatus;
    timestamp : Time.Time;
    rejectionReason : ?Text;
    esewaPayoutAttempt : ?EsewaPayoutAttempt;
  };
  type Transaction = {
    amount : Nat;
    status : TransactionStatus;
    timestamp : Time.Time;
    transactionType : { #deposit; #gameWin; #withdrawal };
  };

  type GameResult = {
    gameName : Text;
    outcome : Text;
    winnings : Nat;
    timestamp : Time.Time;
  };

  type EsewaMerchantConfig = {
    merchantId : Text;
    username : Text;
    password : Text;
    apiEndpoint : Text;
  };

  type EsewaPayoutAttempt = {
    requestTimestamp : Time.Time;
    responseTimestamp : ?Time.Time;
    responseStatus : ?Text;
  };

  // User profiles
  let userProfiles = Map.empty<Principal, UserProfile>();

  // Stores wallet balances for all users
  let walletBalances = Map.empty<Principal, Nat>();

  // Stores transaction history for all users
  let transactions = Map.empty<Principal, List.List<Transaction>>();

  // Stores withdrawal requests for all users
  let withdrawalRequests = Map.empty<Principal, List.List<WithdrawalRequest>>();

  // Stores game results for all users
  let gameResults = Map.empty<Principal, List.List<GameResult>>();

  // Stores eSewa merchant configuration
  var esewaMerchantConfig : ?EsewaMerchantConfig = null;

  // User Profile Functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Wallet Balance Functions
  public query ({ caller }) func getMyBalance() : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view balance");
    };
    switch (walletBalances.get(caller)) {
      case (null) { 0 };
      case (?balance) { balance };
    };
  };

  // Utility function to get transaction history for a user
  func getTransactionHistory(user : Principal) : [Transaction] {
    switch (transactions.get(user)) {
      case (null) {
        [];
      };
      case (?userTxns) {
        userTxns.reverse().toArray();
      };
    };
  };

  // Utility function to get withdrawal history for a user
  func getWithdrawalHistory(user : Principal) : [WithdrawalRequest] {
    switch (withdrawalRequests.get(user)) {
      case (null) {
        [];
      };
      case (?userHistory) {
        userHistory.reverse().toArray();
      };
    };
  };

  // Public API to get transaction history (sorted by timestamp)
  public query ({ caller }) func getMyTransactionHistory() : async [Transaction] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view transaction history");
    };
    getTransactionHistory(caller);
  };

  // Public API to get withdrawal history (sorted reverse by timestamp)
  public query ({ caller }) func getMyWithdrawalHistory() : async [WithdrawalRequest] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view withdrawal history");
    };
    getWithdrawalHistory(caller);
  };

  // Public API to get filtered transaction history (sorted by timestamp)
  public query ({ caller }) func getMyFilteredTransactionHistory(fromTime : ?Time.Time, toTime : ?Time.Time, minAmount : ?Nat, maxAmount : ?Nat, status : ?TransactionStatus) : async [Transaction] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view transaction history");
    };
    let filtered = getTransactionHistory(caller).filter(
      func(tx) {
        let timeOk = switch (fromTime, toTime) {
          case (null, null) { true };
          case (null, ?toT) { tx.timestamp <= toT };
          case (?fromT, null) { tx.timestamp >= fromT };
          case (?fromT, ?toT) { tx.timestamp >= fromT and tx.timestamp <= toT };
        };
        let amountOk = switch (minAmount, maxAmount) {
          case (null, null) { true };
          case (null, ?maxA) { tx.amount <= maxA };
          case (?minA, null) { tx.amount >= minA };
          case (?minA, ?maxA) { tx.amount >= minA and tx.amount <= maxA };
        };
        let statusOk = switch (status) {
          case (null) { true };
          case (?s) { tx.status == s };
        };
        timeOk and amountOk and statusOk;
      }
    );
    filtered;
  };

  // Public API to get filtered withdrawal requests (sorted by timestamp)
  public query ({ caller }) func getMyFilteredWithdrawalRequests(fromTime : ?Time.Time, toTime : ?Time.Time, minAmount : ?Nat, maxAmount : ?Nat, status : ?WithdrawalStatus) : async [WithdrawalRequest] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view withdrawal requests");
    };
    let filtered = getWithdrawalHistory(caller).filter(
      func(req) {
        let timeOk = switch (fromTime, toTime) {
          case (null, null) { true };
          case (null, ?toT) { req.timestamp <= toT };
          case (?fromT, null) { req.timestamp >= fromT };
          case (?fromT, ?toT) { req.timestamp >= fromT and req.timestamp <= toT };
        };
        let amountOk = switch (minAmount, maxAmount) {
          case (null, null) { true };
          case (null, ?maxA) { req.amount <= maxA };
          case (?minA, null) { req.amount >= minA };
          case (?minA, ?maxA) { req.amount >= minA and req.amount <= maxA };
        };
        let statusOk = switch (status) {
          case (null) { true };
          case (?s) { req.status == s };
        };
        timeOk and amountOk and statusOk;
      }
    );
    filtered;
  };

  // Create withdrawal request (eSewa only)
  public shared ({ caller }) func createWithdrawalRequest(method : WithdrawalMethod, destinationAccount : Text, amount : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create withdrawal requests");
    };

    // Explicitly validate that only eSewa is allowed
    switch (method) {
      case (#esewa) { /* Valid */ };
    };

    if (amount == 0) {
      Runtime.trap("Withdrawal amount must be greater than zero");
    };

    let currentBalance = switch (walletBalances.get(caller)) {
      case (null) { 0 };
      case (?balance) { balance };
    };

    if (amount > currentBalance) {
      Runtime.trap("Insufficient balance for withdrawal");
    };

    let newRequest : WithdrawalRequest = {
      method = method;
      destinationAccount = destinationAccount;
      amount = amount;
      status = #pending;
      timestamp = Time.now();
      rejectionReason = null;
      esewaPayoutAttempt = null;
    };

    let userRequests = switch (withdrawalRequests.get(caller)) {
      case (null) { List.empty<WithdrawalRequest>() };
      case (?requests) { requests };
    };

    userRequests.add(newRequest);
    withdrawalRequests.add(caller, userRequests);

    walletBalances.add(caller, currentBalance - amount);

    // Add transaction record
    let newTransaction : Transaction = {
      amount = amount;
      status = #pending;
      timestamp = Time.now();
      transactionType = #withdrawal;
    };

    let userTransactions = switch (transactions.get(caller)) {
      case (null) { List.empty<Transaction>() };
      case (?txns) { txns };
    };

    userTransactions.add(newTransaction);
    transactions.add(caller, userTransactions);
  };

  // Get eSewa merchant configuration (admin only)
  public query ({ caller }) func getEsewaMerchantConfig() : async ?EsewaMerchantConfig {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can get eSewa merchant config");
    };
    esewaMerchantConfig;
  };

  // Set eSewa merchant configuration (admin only)
  public shared ({ caller }) func setEsewaMerchantConfig(config : EsewaMerchantConfig) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can set eSewa merchant config");
    };
    esewaMerchantConfig := ?config;
  };

  // Admin Function to get all withdrawal requests (pending, approved, rejected, marked as paid option) sorted by timestamp
  public query ({ caller }) func getAllWithdrawalRequestsAdmin() : async [(Principal, [WithdrawalRequest])] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };

    let allRequests = List.empty<(Principal, WithdrawalRequest)>();

    for ((user, requests) in withdrawalRequests.entries()) {
      for (request in requests.values()) {
        allRequests.add((user, request));
      };
    };

    let allRequestsArray = allRequests.reverse().toArray();

    // Sort by timestamp (descending)
    let sorted = allRequestsArray.sort(
      func(a : (Principal, WithdrawalRequest), b : (Principal, WithdrawalRequest)) : Order.Order {
        if (a.1.timestamp < b.1.timestamp) {
          #greater;
        } else if (a.1.timestamp > b.1.timestamp) {
          #less;
        } else {
          #equal;
        };
      }
    );

    // Group by user
    let grouped = Map.empty<Principal, List.List<WithdrawalRequest>>();
    for ((user, request) in sorted.values()) {
      let userList = switch (grouped.get(user)) {
        case (null) { List.empty<WithdrawalRequest>() };
        case (?list) { list };
      };
      userList.add(request);
      grouped.add(user, userList);
    };

    let result = List.empty<(Principal, [WithdrawalRequest])>();
    for ((user, requestList) in grouped.entries()) {
      result.add((user, requestList.toArray()));
    };

    result.toArray();
  };

  // Admin function to update the status of a withdrawal request
  public shared ({ caller }) func updateWithdrawalRequestStatus(user : Principal, requestIndex : Nat, newStatus : WithdrawalStatus, rejectionReason : ?Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };

    let userRequests = switch (withdrawalRequests.get(user)) {
      case (null) { Runtime.trap("Withdrawal requests not found for user"); };
      case (?requests) { requests };
    };

    if (requestIndex >= userRequests.size()) {
      Runtime.trap("Invalid withdrawal request index");
    };

    let requestsArray = userRequests.toArray();
    let requestData = requestsArray[requestIndex];

    if (requestData.status == #paid) {
      Runtime.trap("Cannot update status for a paid request");
    };

    let updatedRequest : WithdrawalRequest = {
      method = requestData.method;
      destinationAccount = requestData.destinationAccount;
      amount = requestData.amount;
      status = newStatus;
      timestamp = requestData.timestamp;
      rejectionReason = if (newStatus == #rejected) {
        switch (rejectionReason) {
          case (null) { Runtime.trap("Rejection reason required"); };
          case (?reason) { ?reason };
        };
      } else {
        null;
      };
      esewaPayoutAttempt = requestData.esewaPayoutAttempt;
    };

    // If rejected, refund the balance
    if (newStatus == #rejected) {
      let currentBalance = switch (walletBalances.get(user)) {
        case (null) { 0 };
        case (?balance) { balance };
      };
      walletBalances.add(user, currentBalance + requestData.amount);
    };

    let updatedRequestsArray = Array.tabulate(
      requestsArray.size(),
      func(i : Nat) : WithdrawalRequest {
        if (i == requestIndex) { updatedRequest } else { requestsArray[i] };
      }
    );

    let updatedRequestsList = List.fromArray<WithdrawalRequest>(updatedRequestsArray);
    withdrawalRequests.add(user, updatedRequestsList);
  };

  // Admin function to approve eSewa withdrawal and initiate payout
  public shared ({ caller }) func approveAndInitiateEsewaPayout(user : Principal, requestIndex : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };

    let userRequests = switch (withdrawalRequests.get(user)) {
      case (null) { Runtime.trap("Withdrawal requests not found for user"); };
      case (?requests) { requests };
    };

    if (requestIndex >= userRequests.size()) {
      Runtime.trap("Invalid withdrawal request index");
    };

    let requestsArray = userRequests.toArray();
    let requestData = requestsArray[requestIndex];

    if (requestData.status != #approved) {
      Runtime.trap("Request must be approved before payout attempt");
    };

    let payoutAttempt : EsewaPayoutAttempt = {
      requestTimestamp = Time.now();
      responseTimestamp = null;
      responseStatus = null;
    };

    let updatedRequest : WithdrawalRequest = {
      requestData with
      esewaPayoutAttempt = ?payoutAttempt;
    };

    let updatedRequestsArray = Array.tabulate(
      requestsArray.size(),
      func(i : Nat) : WithdrawalRequest {
        if (i == requestIndex) { updatedRequest } else { requestsArray[i] };
      }
    );

    let updatedRequestsList = List.fromArray<WithdrawalRequest>(updatedRequestsArray);
    withdrawalRequests.add(user, updatedRequestsList);
  };

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // Mini-game: Coin Flip
  public shared ({ caller }) func playCoinFlip(guess : Bool) : async GameResult {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can play games");
    };

    // Deterministic outcome based on timestamp
    let timestamp = Time.now();
    let natTimestamp = Int.abs(timestamp).toNat();
    let outcome = (natTimestamp % 2) == 0;
    let won = outcome == guess;
    let winnings = if (won) { 10 } else { 0 };

    let result : GameResult = {
      gameName = "Coin Flip";
      outcome = if (won) { "Win" } else { "Loss" };
      winnings = winnings;
      timestamp = timestamp;
    };

    // Update balance if won
    if (won) {
      let currentBalance = switch (walletBalances.get(caller)) {
        case (null) { 0 };
        case (?balance) { balance };
      };
      walletBalances.add(caller, currentBalance + winnings);

      // Add transaction record
      let newTransaction : Transaction = {
        amount = winnings;
        status = #success;
        timestamp = timestamp;
        transactionType = #gameWin;
      };

      let userTransactions = switch (transactions.get(caller)) {
        case (null) { List.empty<Transaction>() };
        case (?txns) { txns };
      };

      userTransactions.add(newTransaction);
      transactions.add(caller, userTransactions);
    };

    // Store game result
    let userResults = switch (gameResults.get(caller)) {
      case (null) { List.empty<GameResult>() };
      case (?results) { results };
    };

    userResults.add(result);
    gameResults.add(caller, userResults);

    result;
  };

  // Mini-game: Dice Roll
  public shared ({ caller }) func playDiceRoll(guess : Nat) : async GameResult {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can play games");
    };

    if (guess < 1 or guess > 6) {
      Runtime.trap("Guess must be between 1 and 6");
    };

    // Deterministic outcome based on timestamp
    let timestamp = Time.now();
    let natTimestamp = Int.abs(timestamp).toNat();
    let outcome = (natTimestamp % 6) + 1;
    let won = outcome == guess;
    let winnings = if (won) { 50 } else { 0 };

    let result : GameResult = {
      gameName = "Dice Roll";
      outcome = if (won) { "Win (rolled " # outcome.toText() # ")" } else { "Loss (rolled " # outcome.toText() # ")" };
      winnings = winnings;
      timestamp = timestamp;
    };

    // Update balance if won
    if (won) {
      let currentBalance = switch (walletBalances.get(caller)) {
        case (null) { 0 };
        case (?balance) { balance };
      };
      walletBalances.add(caller, currentBalance + winnings);

      // Add transaction record
      let newTransaction : Transaction = {
        amount = winnings;
        status = #success;
        timestamp = timestamp;
        transactionType = #gameWin;
      };

      let userTransactions = switch (transactions.get(caller)) {
        case (null) { List.empty<Transaction>() };
        case (?txns) { txns };
      };

      userTransactions.add(newTransaction);
      transactions.add(caller, userTransactions);
    };

    // Store game result
    let userResults = switch (gameResults.get(caller)) {
      case (null) { List.empty<GameResult>() };
      case (?results) { results };
    };

    userResults.add(result);
    gameResults.add(caller, userResults);

    result;
  };

  // Get game results history
  public query ({ caller }) func getMyGameResults() : async [GameResult] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view game results");
    };
    switch (gameResults.get(caller)) {
      case (null) { [] };
      case (?results) { results.reverse().toArray() };
    };
  };
};
