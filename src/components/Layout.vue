<script setup lang="ts">
import { ref } from 'vue'
import Navbar from './Navbar.vue'
import Sidebar from './Sidebar.vue'

const isCollapsed = ref(false)

const toggleCollapsed = () => {
  isCollapsed.value = !isCollapsed.value
}
</script>

<template>
  <a-layout class="app-layout">
    <a-layout-header class="app-header">
      <Navbar
        :is-collapsed="isCollapsed"
        @toggle-sidebar="toggleCollapsed"
      />
    </a-layout-header>

    <a-layout class="app-body">
      <a-layout-sider
        width="240"
        :collapsed-width="60"
        v-model:collapsed="isCollapsed"
        class="app-sider"
      >
        <Sidebar :is-collapsed="isCollapsed" />
      </a-layout-sider>

      <a-layout class="app-content-wrapper">
        <a-layout-content class="app-content">
          <router-view />
        </a-layout-content>
      </a-layout>
    </a-layout>
  </a-layout>
</template>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: #fff;
  padding: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.09);
  height: 64px;
  line-height: 64px;
}

.app-body {
  margin-top: 64px;
  min-height: calc(100vh - 64px);
  position: relative;
}

.app-sider {
  position: fixed;
  left: 0;
  top: 64px;
  bottom: 0;
  z-index: 99;
  overflow-y: auto;
  background: #fff;
  transition: all 0.3s;
}

.app-sider::-webkit-scrollbar {
  width: 6px;
}

.app-sider::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 3px;
}

.app-sider::-webkit-scrollbar-track {
  background: #f0f0f0;
}

.app-content-wrapper {
  margin-left: 240px;
  transition: margin-left 0.3s;
  min-height: calc(100vh - 64px);
}

.app-sider.ant-layout-sider-collapsed ~ .app-content-wrapper {
  margin-left: 60px;
}

.app-content {
  padding: 24px;
  background: #fafafa;
  min-height: calc(100vh - 64px);
  overflow-y: auto;
}

.app-content::-webkit-scrollbar {
  width: 8px;
}

.app-content::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 4px;
}

.app-content::-webkit-scrollbar-track {
  background: #f0f0f0;
}

:deep(.ant-layout-header) {
  padding: 0;
}
</style>