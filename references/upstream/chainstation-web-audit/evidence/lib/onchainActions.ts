import { Abi, Address, Hex, ContractFunctionArgs, ContractFunctionName } from 'viem'
import { readContract, WriteContractParameters, SendTransactionParameters } from 'wagmi/actions'
import type { AttestationDraft } from './eas'
import type { config } from './wagmi-config'

/**
 * Persist storage expectations with a step so its validity can be checked again after a reload.
 * A match permits execution; a mismatch permanently invalidates the action. Failed reads remain retryable.
 *
 * @example
 *   precheck: {
 *     type: 'STORAGE_EQUALS',
 *     entries: [{
 *       chainId: 1,
 *       address: '0xc3f733ca98E0daD0386979Eb96fb1722A1A05E69',
 *       slot: '0x7ee110df0624034651c6e4e551021aab19e55a24e99b6c3a8a796ac47ec78f57',
 *       expected: '0x0000000000000000000000004593f6295ed0e161cc33030007f5d1e733833754',
 *     }],
 *   }
 */
export interface StoragePrecheck {
  type: 'STORAGE_EQUALS'
  entries: { chainId: number; address: Address; slot: Hex; expected: Hex }[]
}

export type StepPrecheck = StoragePrecheck | ((rc: typeof readContract) => Promise<boolean>)

/**
 * Shared configuration for ordered contract calls which must execute atomically on one account and chain.
 */
export interface AtomicBatchStepBase {
  type: 'ATOMIC_BATCH'
  label: string
  chainId: number
  userAddress: Address
  calls: { label: string; to: Address; data: Hex; value?: bigint }[]
  precheck?: StoragePrecheck
}

/**
 * An on-chain outcome; reverted transaction timestamps record when failure was observed.
 */
export type AtomicBatchReceipt = { hash: Hex; timestamp: number; failed: boolean }

/**
 * An unsubmitted batch; no wallet batch identifier or confirmation receipts exist yet.
 */
export interface AtomicBatchStepPending extends AtomicBatchStepBase {
  batchId?: never
  receipts?: never
}

/**
 * A submitted batch whose persisted identifier must be polled without resubmitting its calls.
 */
export interface AtomicBatchStepSubmitted extends AtomicBatchStepBase {
  batchId: string
  receipts?: never
}

/**
 * A finalized atomic batch with at least one transaction receipt, including each receipt's success or failure.
 */
export interface AtomicBatchStepComplete extends AtomicBatchStepBase {
  batchId: string
  receipts: [AtomicBatchReceipt, ...AtomicBatchReceipt[]]
}

/**
 * Core parameters for a step that triggers a `writeContract` or `sendTransaction` action
 */
export interface ContractActionStepBase<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> {
  type: 'CONTRACT'
  label: string
  config:
    | WriteContractParameters<
        abi,
        functionName,
        ContractFunctionArgs<abi, 'nonpayable' | 'payable', functionName>,
        typeof config,
        (typeof config)['chains'][number]['id']
      >
    | SendTransactionParameters<typeof config, (typeof config)['chains'][number]['id']>
  /**
   * Callback checks skip a step when true. Serializable storage checks invalidate the action on mismatch.
   *
   * @example
   * precheck: async (rc) => {
   *   const allowance = await rc({
   *     address: TOKEN_ADDRESS,
   *     abi: erc20Abi,
   *     functionName: 'allowance',
   *     args: [userAddress, spenderAddress]
   *   })
   *   return allowance >= amountNeeded
   * }
   */
  precheck?: StepPrecheck
  userAddress: Address
}

/**
 * A ContractStep that is not finalized.
 * If it has a `txPending` property, it has been submitted to the mempool, but is not yet on-chain.
 */
export interface ContractStepPending<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> extends ContractActionStepBase<abi, functionName> {
  txPending?: {
    hash: `0x${string}`
    timestamp: number
  }
}

/**
 * A ContractStep that was skipped because the precheck returned true.
 */
export interface ContractStepSkipped<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> extends ContractActionStepBase<abi, functionName> {
  skipped: true
}

/**
 * A ContractStep that was mined; its transaction records whether execution reverted.
 */
export interface ContractStepComplete<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> extends ContractActionStepBase<abi, functionName> {
  tx: {
    hash: `0x${string}`
    timestamp: number
    failed: boolean
  }
}

/**
 * Helper function for Contract Steps
 *
 * Typescript only infers generic types from arguments to functions, so in order to not be so verbose with types
 * when saving an object separately from using it in a function, this function can be used.
 *
 * See ADR0014 for further details.
 */
export function constructContractStep<
  const abi extends Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'>
>(step: ContractStepPending<abi, functionName>): ContractStepPending<abi, functionName> {
  return step
}

export interface AttestationStepPending {
  type: 'ATTEST'
  label: string
  msg: AttestationDraft
  chainId: number
  userAddress: Address
}
export interface AttestationStepComplete extends AttestationStepPending {
  uid: `0x${string}`
  timestamp: number
}

export interface RevokeAttestationsStepPending {
  type: 'REVOKE'
  label: string
  uids: `0x${string}`[]
  chainId: number
  userAddress: Address
}
export interface RevokeAttestationsStepComplete extends RevokeAttestationsStepPending {
  timestamp: number
}

export type ActionStep<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> =
  | AtomicBatchStepPending
  | AtomicBatchStepSubmitted
  | AtomicBatchStepComplete
  | ContractStepPending<abi, functionName>
  | ContractStepSkipped<abi, functionName>
  | ContractStepComplete<abi, functionName>
  | AttestationStepPending
  | AttestationStepComplete
  | RevokeAttestationsStepPending
  | RevokeAttestationsStepComplete

interface BaseAction<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> {
  id: string
  label: string
  details?: string
  invalidated?: boolean
  fromAddress: Address
  steps: ActionStep<abi, functionName>[]
}
export interface ModifyUserListAction extends BaseAction {
  listTitle: string
}
export interface ContractAction<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> extends BaseAction<abi, functionName> {
  steps: (
    | AtomicBatchStepPending
    | AtomicBatchStepSubmitted
    | AtomicBatchStepComplete
    | ContractStepPending<abi, functionName>
    | ContractStepSkipped<abi, functionName>
    | ContractStepComplete<abi, functionName>
  )[]
}

export type Action<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
> = BaseAction | ModifyUserListAction | ContractAction<abi, functionName>

/**
 * Determine whether every step has finished without an on-chain failure.
 */
export function actionIsComplete<
  abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
>(action: BaseAction<abi, functionName>) {
  return !actionHasFailed(action) && !action.steps.some((s) => !stepIsComplete<abi, functionName>(s))
}

/**
 * Derive terminal action failure solely from the transaction outcomes of contract and atomic-batch steps.
 */
export function actionHasFailed(action: Pick<Action, 'steps'>) {
  return action.steps.some((step) =>
    step.type === 'CONTRACT'
      ? 'tx' in step && step.tx.failed === true
      : step.type === 'ATOMIC_BATCH' && step.receipts?.some((receipt) => receipt.failed === true)
  )
}

/**
 * Determine completion from a step's persisted confirmation metadata.
 */
export function stepIsComplete<
  const abi extends Abi = Abi,
  functionName extends ContractFunctionName<abi, 'nonpayable' | 'payable'> = ContractFunctionName<
    abi,
    'nonpayable' | 'payable'
  >
>(step: ActionStep<abi, functionName>) {
  switch (step.type) {
    case 'ATOMIC_BATCH': {
      return step.receipts !== undefined
    }
    case 'CONTRACT': {
      return 'tx' in step || 'skipped' in step
    }
    case 'ATTEST': {
      return 'uid' in step
    }
    case 'REVOKE': {
      return 'timestamp' in step
    }
    default: {
      throw new Error(`Unknown step type '${(step as any).type}'`)
    }
  }
}

/**
 * Retain multi-step actions, protected single steps, and failed requests awaiting investigation.
 */
export function shouldQueueAction(action: Pick<Action, 'steps'>) {
  return (
    actionHasFailed(action) ||
    action.steps.length > 1 ||
    action.steps.some(
      (step) => step.type === 'ATOMIC_BATCH' || (step.type === 'CONTRACT' && typeof step.precheck === 'object')
    )
  )
}
