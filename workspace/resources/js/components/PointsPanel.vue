<template>
  <section class="points-panel">
    <h2>Member points</h2>
    <p v-if="error">{{ error }}</p>
    <p v-else>{{ points }} points · {{ tier }}</p>
  </section>
</template>

<script>
// Vue component (structure only in this Node-simulated package).
// Data comes through resources/js/api/points.js normalizePointsResponse,
// which must accept both the legacy v1 and new v2 payloads.
export default {
  name: 'PointsPanel',
  props: { memberId: { type: String, required: true } },
  data: () => ({ points: 0, tier: 'bronze', error: null })
};
</script>
