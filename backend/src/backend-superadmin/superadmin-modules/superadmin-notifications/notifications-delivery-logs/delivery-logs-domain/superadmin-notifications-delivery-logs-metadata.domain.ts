// Allowlisted internal delivery outcome; never copies provider messages, addresses, payloads or cost.
export function validateAttemptMetadata(channel:unknown,attemptNumber:unknown,status:unknown,failureCode:unknown){
  if(typeof channel!=='string'||!['EMAIL','SMS','WHATSAPP'].includes(channel))throw Error('ATTEMPT_CHANNEL_INVALID');
  if(typeof attemptNumber!=='number'||!Number.isInteger(attemptNumber)||attemptNumber<1||attemptNumber>2147483647)throw Error('ATTEMPT_NUMBER_INVALID');
  if(typeof status!=='string'||!['DELIVERED','SENT','FAILED','BOUNCED'].includes(status))throw Error('ATTEMPT_STATUS_INVALID');
  if(failureCode!==null&&(typeof failureCode!=='string'||!['TRANSPORT_FAILURE','PROVIDER_FAILURE','POLICY_DENIED','TIMEOUT'].includes(failureCode)||!['FAILED','BOUNCED'].includes(status)))throw Error('ATTEMPT_FAILURE_INVALID');
  return Object.freeze({channel,attemptNumber,status,failureCode});
}
