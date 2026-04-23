<script setup lang="ts">
const props = defineProps<{
  title?: string
}>()
</script>

<template>
  <div class="placeholder-view">
    <div class="placeholder-content">
      <div class="placeholder-icon">🔨</div>
      <h1>{{ title || '功能开发中' }}</h1>
      <p>该功能正在开发中，敬请期待！</p>
    </div>
  </div>
</template>

<style scoped>
.placeholder-view {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  background-color: #f5f7fa;
}

.placeholder-content {
  text-align: center;
  padding: 60px 40px;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.placeholder-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

h1 {
  font-size: 24px;
  color: #333;
  margin-bottom: 12px;
}

p {
  color: #666;
  font-size: 16px;
}
</style>
