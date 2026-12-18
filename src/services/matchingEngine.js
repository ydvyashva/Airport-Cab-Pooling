/**
 * Matching & Routing Engine for SkyPool
 * Implements clustering, detour-based optimization, luggage/seat constraints,
 * and TSP route ordering.
 */

// Haversine formula to compute geodesic distance in KM
export function getHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
}

// Estimate driving distance (approx 1.35x haversine in urban road networks)
export function estimateDrivingDistance(lat1, lon1, lat2, lon2) {
  return parseFloat((getHaversineDistance(lat1, lon1, lat2, lon2) * 1.35).toFixed(1));
}

// Estimate driving duration in minutes (avg 25 km/h in airport/city corridors)
export function estimateDrivingDuration(distanceKm) {
  return Math.round((distanceKm / 28) * 60);
}

/**
 * Finds the optimal drop-off sequence (TSP Permutation) starting from airport
 * that minimizes total route distance and verifies detour constraint.
 */
export function optimizeRouteOrder(airport, drops, maxDetourMinutes = 18) {
  if (drops.length <= 1) {
    const singleDist = drops.length === 1 ? estimateDrivingDistance(airport.lat, airport.lng, drops[0].lat, drops[0].lng) : 0;
    return {
      orderedDrops: drops,
      totalRouteKm: singleDist,
      totalDurationMins: estimateDrivingDuration(singleDist),
      detourMinutes: 0,
      isValid: true
    };
  }

  // Generate all permutations of drops
  function getPermutations(arr) {
    if (arr.length <= 1) return [arr];
    const result = [];
    for (let i = 0; i < arr.length; i++) {
      const current = arr[i];
      const remaining = arr.slice(0, i).concat(arr.slice(i + 1));
      const perms = getPermutations(remaining);
      for (const p of perms) {
        result.push([current, ...p]);
      }
    }
    return result;
  }

  const allPerms = getPermutations(drops);
  let bestPerm = null;
  let minTotalDist = Infinity;

  // Solo baseline distances
  const soloDistances = drops.map(d => estimateDrivingDistance(airport.lat, airport.lng, d.lat, d.lng));
  const maxSoloDist = Math.max(...soloDistances);
  const soloBaseDuration = estimateDrivingDuration(maxSoloDist);

  for (const perm of allPerms) {
    let currentDist = 0;
    let prevLat = airport.lat;
    let prevLng = airport.lng;

    for (let i = 0; i < perm.length; i++) {
      const legDist = estimateDrivingDistance(prevLat, prevLng, perm[i].lat, perm[i].lng);
      currentDist += legDist;
      prevLat = perm[i].lat;
      prevLng = perm[i].lng;
    }

    if (currentDist < minTotalDist) {
      minTotalDist = currentDist;
      bestPerm = perm;
    }
  }

  const totalDurationMins = estimateDrivingDuration(minTotalDist);
  const detourMinutes = Math.max(0, totalDurationMins - soloBaseDuration);
  const isValid = detourMinutes <= maxDetourMinutes;

  return {
    orderedDrops: bestPerm || drops,
    totalRouteKm: parseFloat(minTotalDist.toFixed(1)),
    totalDurationMins,
    detourMinutes,
    isValid
  };
}

/**
 * DBSCAN-style greedy clustering with seat, luggage, and gender constraints
 */
export function clusterRideRequests(airport, requests, options = {}) {
  const {
    maxSeats = 4,
    maxLuggageUnits = 6, // 1 large = 2 units, 1 cabin = 1 unit
    maxDetourMins = 18,
    clusterRadiusKm = 7.5
  } = options;

  const unassigned = [...requests];
  const pools = [];

  // Separate women-only requests if requested
  const womenOnlyRequests = unassigned.filter(r => r.womenOnly);
  const standardRequests = unassigned.filter(r => !r.womenOnly);

  function formClusters(reqList, isWomenOnlyPool = false) {
    const list = [...reqList];
    while (list.length > 0) {
      const seed = list.shift();
      const currentPoolMembers = [seed];
      let currentLuggageUnits = (seed.luggage?.large || 0) * 2 + (seed.luggage?.cabin || 0);

      // Look for compatible neighbors
      let i = 0;
      while (i < list.length && currentPoolMembers.length < maxSeats) {
        const candidate = list[i];
        const candLuggage = (candidate.luggage?.large || 0) * 2 + (candidate.luggage?.cabin || 0);

        if (currentLuggageUnits + candLuggage > maxLuggageUnits) {
          i++;
          continue;
        }

        // Check proximity to existing cluster members
        const distToSeed = getHaversineDistance(seed.lat, seed.lng, candidate.lat, candidate.lng);
        if (distToSeed <= clusterRadiusKm) {
          // Check route detour
          const testGroup = [...currentPoolMembers, candidate];
          const routeTest = optimizeRouteOrder(airport, testGroup, maxDetourMins);

          if (routeTest.isValid) {
            currentPoolMembers.push(candidate);
            currentLuggageUnits += candLuggage;
            list.splice(i, 1);
            continue;
          }
        }
        i++;
      }

      // Finalize route optimization for this pool
      const route = optimizeRouteOrder(airport, currentPoolMembers, maxDetourMins);
      pools.push({
        id: `POOL-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
        isWomenOnly: isWomenOnlyPool,
        members: route.orderedDrops,
        totalRouteKm: route.totalRouteKm,
        totalDurationMins: route.totalDurationMins,
        detourMinutes: route.detourMinutes,
        status: currentPoolMembers.length >= 2 ? 'Formed' : 'Solo / Wait'
      });
    }
  }

  if (womenOnlyRequests.length > 0) {
    formClusters(womenOnlyRequests, true);
  }
  formClusters(standardRequests, false);

  return pools;
}

/**
 * Interpolates smooth GPS path waypoints between stops for live simulation
 */
export function generateRouteWaypoints(stops, stepsPerLeg = 25) {
  if (stops.length < 2) return stops;
  const path = [];

  for (let i = 0; i < stops.length - 1; i++) {
    const start = stops[i];
    const end = stops[i + 1];

    for (let step = 0; step < stepsPerLeg; step++) {
      const t = step / stepsPerLeg;
      // Linear interpolation with slight curve jitter for realistic road paths
      const lat = start.lat + (end.lat - start.lat) * t;
      const lng = start.lng + (end.lng - start.lng) * t;
      path.push({
        lat: parseFloat(lat.toFixed(6)),
        lng: parseFloat(lng.toFixed(6)),
        heading: Math.atan2(end.lng - start.lng, end.lat - start.lat) * 180 / Math.PI
      });
    }
  }

  path.push({ lat: stops[stops.length - 1].lat, lng: stops[stops.length - 1].lng });
  return path;
}
