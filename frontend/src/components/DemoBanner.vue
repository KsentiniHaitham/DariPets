<script setup>
import { useI18n } from 'vue-i18n'
import { demoMode } from '@/demo'

const { t } = useI18n()
</script>

<template>
  <div v-if="demoMode" class="demo-banner" role="status">
    <strong>{{ t('demo.label') }}</strong>
    <span>{{ t('demo.text') }}</span>
  </div>
</template>

<style scoped>
.demo-banner {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 10px;
  padding: 10px 16px; text-align: center; font-size: 14px;
  color: #713f12; background: #fef9c3; border-bottom: 1px solid #fde047;
}
.demo-banner strong {
  padding: 1px 10px; border-radius: 100px; font-size: 12px; background: #facc15; color: #422006;
}
</style>
