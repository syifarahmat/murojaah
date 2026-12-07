<script setup lang="ts">
/* Arena Panel Decor, Floating Rounded Shapes Behind The Panel Content.
   Adapted From The HardSoftly Slim Decor Pattern: Translucent Rounded
   Rectangles And One Soft Glow Drift Slowly, Transform Only, So The
   Animation Stays On The Compositor. Each Shape Gets Its Own Random
   Drift On Mount: Distance, Duration, Delay, And A Small Rotation
   Wobble, Through CSS Custom Properties Consumed By The
   Arena Decor Drift Keyframes In Main CSS. The Shapes Are Built In
   On Mounted Only, Never During Server Render, So The Random Values
   Cannot Cause A Hydration Mismatch. The Animation Stops Entirely
   Under Prefers Reduced Motion. */
import { onMounted, ref } from 'vue'

interface ArenaDecorShape {
  classes: string
  rotate: number
  driftX: number
  driftY: number
  driftRotate: number
  duration: number
  delay: number
}

const MINIMUM_DRIFT_DISTANCE_PIXELS = -32
const MAXIMUM_DRIFT_DISTANCE_PIXELS = 32
const MINIMUM_ROTATION_WOBBLE_DEGREES = -8
const MAXIMUM_ROTATION_WOBBLE_DEGREES = 8
const MINIMUM_DRIFT_DURATION_SECONDS = 8
const MAXIMUM_DRIFT_DURATION_SECONDS = 14
const MAXIMUM_DRIFT_DELAY_SECONDS = 12

const PANEL_DECOR_SHAPES: Array<{ classes: string, rotate: number }> = [
  {
    classes: 'absolute -top-12 -left-12 h-[150px] w-[150px] rounded-[32px] arena-decor-shape-emerald',
    rotate: -25
  },
  {
    classes: 'absolute -bottom-16 -right-10 h-[170px] w-[170px] rounded-[38px] arena-decor-shape-slate',
    rotate: 15
  },
  {
    classes: 'absolute -top-10 -right-8 h-[130px] w-[130px] rounded-full blur-[40px] arena-decor-shape-glow',
    rotate: 0
  }
]

function randomBetween(minimumValue: number, maximumValue: number): number {
  return minimumValue + Math.random() * (maximumValue - minimumValue)
}

function buildDecorShapes(): ArenaDecorShape[] {
  return PANEL_DECOR_SHAPES.map((baseShape) => ({
    ...baseShape,
    driftX: randomBetween(MINIMUM_DRIFT_DISTANCE_PIXELS, MAXIMUM_DRIFT_DISTANCE_PIXELS),
    driftY: randomBetween(MINIMUM_DRIFT_DISTANCE_PIXELS, MAXIMUM_DRIFT_DISTANCE_PIXELS),
    driftRotate: randomBetween(MINIMUM_ROTATION_WOBBLE_DEGREES, MAXIMUM_ROTATION_WOBBLE_DEGREES),
    duration: randomBetween(MINIMUM_DRIFT_DURATION_SECONDS, MAXIMUM_DRIFT_DURATION_SECONDS),
    delay: -randomBetween(0, MAXIMUM_DRIFT_DELAY_SECONDS)
  }))
}

const decorShapes = ref<ArenaDecorShape[]>([])

onMounted(() => {
  decorShapes.value = buildDecorShapes()
})
</script>

<template>
  <div class="arena-panel-decor" aria-hidden="true">
    <div
      v-for="(decorShape, shapeIndex) in decorShapes"
      :key="shapeIndex"
      class="arena-decor-shape"
      :class="decorShape.classes"
      :style="{
        '--arena-shape-rotate': `${decorShape.rotate}deg`,
        '--arena-drift-x': `${decorShape.driftX.toFixed(1)}px`,
        '--arena-drift-y': `${decorShape.driftY.toFixed(1)}px`,
        '--arena-drift-rotate': `${decorShape.driftRotate.toFixed(1)}deg`,
        '--arena-drift-duration': `${decorShape.duration.toFixed(1)}s`,
        '--arena-drift-delay': `${decorShape.delay.toFixed(1)}s`
      }"
    />
  </div>
</template>
