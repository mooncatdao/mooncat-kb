import { getAddress } from 'viem'
import { MoonCatApiDetails, MoonCatDetails } from './types'
import { ACCLIMATOR_ADDRESS, API2_SERVER_ROOT, RESCUE_ADDRESS } from './util'

/**
 * Fetch details about a MoonCat from the API server
 * This is for back-end services; it uses a raw `fetch` call rather than `useQuery` to get the data
 */
async function getMoonCatDetails(rescueOrder: number): Promise<MoonCatDetails | null> {
  const rs = await fetch(`${API2_SERVER_ROOT}/mooncat/traits/${rescueOrder}`, { next: { revalidate: 3600 } })
  if (!rs.ok) {
    console.error('API call returned', rs.status)
    return null
  }

  const details = (await rs.json()) as MoonCatApiDetails
  if (typeof details == 'undefined') {
    console.error('Failed to parse JSON body')
    return null
  }
  // Ensure addresses are in checksummed format
  if (details.owner.value.value) {
    details.owner.value.value = getAddress(details.owner.value.value)
  }
  if (details.rescuer && details.rescuer.value) {
    details.rescuer.value = getAddress(details.rescuer.value)
  }
  if (typeof details.name.value == 'string') {
    details.name.value = details.name.value.trim()
  }

  const isNamed = details.name.isNamed
  const nameType: 'no' | 'yes' | 'hex' | 'redacted' = isNamed
    ? details.name.value === true
      ? 'hex'
      : details.name.value == '\ufffd'
      ? 'redacted'
      : 'yes'
    : 'no'

  const result: MoonCatDetails = {
    ...details,
    isAcclimated: details.owner[RESCUE_ADDRESS].value.toLowerCase() == ACCLIMATOR_ADDRESS.toLowerCase(),
    ownerAddress: details.owner.value.value,
    rescuerAddress: details.rescuer && details.rescuer.value ? details.rescuer.value : null,
    nameType
  } as MoonCatDetails

  return result
}

export default getMoonCatDetails
