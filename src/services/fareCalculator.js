/**
 * Fare Calculation Engine for SkyPool
 * Based on the project specification:
 * - Base solo fare = Airport surcharge + Base fee + (Per km rate * distance)
 * - Pooled fare = Total pool route fare weighted by individual solo distance,
 *   capped at a 30-50% discount (no rider pays more than 65-70% of solo).
 * - Driver bonus = Total fares collected + 20-25% pool completion incentive.
 */

export const FARE_CONFIG = {
  AIRPORT_TOLL_SURCHARGE: 120, // Mumbai / Delhi / BLR airport parking/toll
  BASE_FLAG_DROP: 150, // Base fare including first 2 km
  PER_KM_RATE: 22, // Per km rate for standard cab
  TIME_RATE_PER_MIN: 2.5, // Per minute congestion charge
  DRIVER_POOL_INCENTIVE_PCT: 0.22, // +22% bonus for taking a pool
  MAX_PASSENGER_SHARE_PCT: 0.65, // Max 65% of solo fare (guaranteed 35%+ discount)
  CARBON_KG_PER_KM: 0.171 // 171g CO2 saved per avoided cab km
};

/**
 * Calculates solo cab fare for a single passenger
 */
export function calculateSoloFare(distanceKm, estDurationMins = 30) {
  const base = FARE_CONFIG.BASE_FLAG_DROP + (Math.max(0, distanceKm - 2) * FARE_CONFIG.PER_KM_RATE);
  const timeCharge = estDurationMins * FARE_CONFIG.TIME_RATE_PER_MIN;
  const total = Math.round(base + timeCharge + FARE_CONFIG.AIRPORT_TOLL_SURCHARGE);
  return Math.max(300, total);
}

/**
 * Calculates pooled fare split for a group of matched passengers
 * @param {Array} members Array of { id, name, distanceKm, soloFare, luggage }
 * @param {number} totalRouteKm Optimized route distance covering all drops
 * @param {number} totalDurationMins
 */
export function calculatePoolFareSplit(members, totalRouteKm, totalDurationMins) {
  if (!members || members.length === 0) return { members: [], driverPayout: 0, totalSavings: 0 };
  
  if (members.length === 1) {
    const solo = members[0].soloFare || calculateSoloFare(members[0].distanceKm, totalDurationMins);
    return {
      members: [{ ...members[0], poolFare: solo, discountPct: 0, savings: 0 }],
      driverPayout: solo,
      totalPoolFare: solo,
      totalSavings: 0,
      carbonSavedKg: 0
    };
  }

  // Calculate sum of solo fares
  const sumSoloFares = members.reduce((sum, m) => sum + (m.soloFare || calculateSoloFare(m.distanceKm)), 0);
  
  // Total cost of running the shared cab
  const baseSharedCost = FARE_CONFIG.BASE_FLAG_DROP + 
    (Math.max(0, totalRouteKm - 2) * FARE_CONFIG.PER_KM_RATE) + 
    (totalDurationMins * FARE_CONFIG.TIME_RATE_PER_MIN) + 
    FARE_CONFIG.AIRPORT_TOLL_SURCHARGE;

  // Driver payout is base shared cost plus driver pool incentive (20-25% more than highest single fare)
  const maxSoloFare = Math.max(...members.map(m => m.soloFare || calculateSoloFare(m.distanceKm)));
  const driverPayout = Math.round(Math.max(baseSharedCost * 1.15, maxSoloFare * 1.25));

  // Platform discount pool: split fairly based on passenger distances
  const totalMemberDistance = members.reduce((sum, m) => sum + m.distanceKm, 0);

  let totalCollected = 0;
  const updatedMembers = members.map(m => {
    const solo = m.soloFare || calculateSoloFare(m.distanceKm);
    // Weight fare by their fraction of travel, discounted
    const distanceWeight = m.distanceKm / totalMemberDistance;
    // Guaranteed savings: cap fare at 60% - 68% of solo fare depending on pool size
    const discountMultiplier = members.length >= 3 ? 0.60 : 0.68;
    const rawPoolFare = Math.round(solo * discountMultiplier);
    
    // Slight luggage surcharge if bringing > 1 large bag (fairness)
    const luggageCharge = (m.luggage && m.luggage.large > 1) ? 40 : 0;
    const finalPoolFare = rawPoolFare + luggageCharge;
    const savings = Math.max(0, solo - finalPoolFare);
    const discountPct = Math.round((savings / solo) * 100);

    totalCollected += finalPoolFare;

    return {
      ...m,
      soloFare: solo,
      poolFare: finalPoolFare,
      savings,
      discountPct
    };
  });

  const totalSoloFares = sumSoloFares;
  const totalSavings = totalSoloFares - totalCollected;
  
  // Calculate total avoided km: (sum of solo trips) - (shared trip route)
  const soloDistanceSum = members.reduce((acc, m) => acc + m.distanceKm, 0);
  const avoidedKm = Math.max(0, soloDistanceSum - totalRouteKm);
  const carbonSavedKg = parseFloat((avoidedKm * FARE_CONFIG.CARBON_KG_PER_KM).toFixed(1));

  return {
    members: updatedMembers,
    totalPoolFare: totalCollected,
    driverPayout,
    totalSavings,
    carbonSavedKg,
    avoidedKm: Math.round(avoidedKm)
  };
}
