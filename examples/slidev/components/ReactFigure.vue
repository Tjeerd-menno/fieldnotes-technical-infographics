<script setup lang="ts">
import { createElement, type ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { onBeforeUnmount, onMounted, shallowRef, watchEffect } from 'vue';

const props = defineProps<{
  component: ComponentType<{ stage?: number }>;
  stage?: number;
}>();
const host = shallowRef<HTMLDivElement>();
let root: Root | undefined;

onMounted(() => {
  if (!host.value) return;
  root = createRoot(host.value);
  watchEffect(() => root?.render(createElement(props.component, { stage: props.stage })));
});
onBeforeUnmount(() => root?.unmount());
</script>

<template>
  <div ref="host" class="fieldnotes-figure" />
</template>
