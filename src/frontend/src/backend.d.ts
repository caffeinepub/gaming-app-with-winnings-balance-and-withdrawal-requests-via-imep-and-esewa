import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface EsewaMerchantConfig {
    username: string;
    password: string;
    merchantId: string;
    apiEndpoint: string;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export type Time = bigint;
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface Transaction {
    status: TransactionStatus;
    transactionType: Variant_deposit_gameWin_withdrawal;
    timestamp: Time;
    amount: bigint;
}
export interface EsewaPayoutAttempt {
    responseStatus?: string;
    responseTimestamp?: Time;
    requestTimestamp: Time;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface WithdrawalRequest {
    status: WithdrawalStatus;
    method: WithdrawalMethod;
    destinationAccount: string;
    rejectionReason?: string;
    timestamp: Time;
    amount: bigint;
    esewaPayoutAttempt?: EsewaPayoutAttempt;
}
export interface GameResult {
    winnings: bigint;
    timestamp: Time;
    gameName: string;
    outcome: string;
}
export interface UserProfile {
    name: string;
}
export enum TransactionStatus {
    pending = "pending",
    success = "success",
    failed = "failed"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_deposit_gameWin_withdrawal {
    deposit = "deposit",
    gameWin = "gameWin",
    withdrawal = "withdrawal"
}
export enum WithdrawalMethod {
    esewa = "esewa"
}
export enum WithdrawalStatus {
    pending = "pending",
    paid = "paid",
    approved = "approved",
    rejected = "rejected",
    failed = "failed"
}
export interface backendInterface {
    approveAndInitiateEsewaPayout(user: Principal, requestIndex: bigint): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createWithdrawalRequest(method: WithdrawalMethod, destinationAccount: string, amount: bigint): Promise<void>;
    getAllWithdrawalRequestsAdmin(): Promise<Array<[Principal, Array<WithdrawalRequest>]>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getEsewaMerchantConfig(): Promise<EsewaMerchantConfig | null>;
    getMyBalance(): Promise<bigint>;
    getMyFilteredTransactionHistory(fromTime: Time | null, toTime: Time | null, minAmount: bigint | null, maxAmount: bigint | null, status: TransactionStatus | null): Promise<Array<Transaction>>;
    getMyFilteredWithdrawalRequests(fromTime: Time | null, toTime: Time | null, minAmount: bigint | null, maxAmount: bigint | null, status: WithdrawalStatus | null): Promise<Array<WithdrawalRequest>>;
    getMyGameResults(): Promise<Array<GameResult>>;
    getMyTransactionHistory(): Promise<Array<Transaction>>;
    getMyWithdrawalHistory(): Promise<Array<WithdrawalRequest>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    playCoinFlip(guess: boolean): Promise<GameResult>;
    playDiceRoll(guess: bigint): Promise<GameResult>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    setEsewaMerchantConfig(config: EsewaMerchantConfig): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    updateWithdrawalRequestStatus(user: Principal, requestIndex: bigint, newStatus: WithdrawalStatus, rejectionReason: string | null): Promise<void>;
}
