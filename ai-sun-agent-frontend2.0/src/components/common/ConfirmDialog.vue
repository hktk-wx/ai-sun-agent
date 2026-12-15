<script setup lang="ts">
import { useUiStore } from '@/stores/ui'
import BaseDialog from './BaseDialog.vue'

const ui = useUiStore()
</script>

<template>
  <BaseDialog
    :open="ui.confirmState !== null"
    :title="ui.confirmState?.title ?? ''"
    size="dialog"
    @close="ui.settleConfirm(false)"
  >
    <template v-if="ui.confirmState">
      <p class="confirm__message">{{ ui.confirmState.message }}</p>
      <div class="confirm__actions">
        <button class="btn-secondary" type="button" @click="ui.settleConfirm(false)">
          {{ ui.confirmState.cancelLabel }}
        </button>
        <button
          class="btn-primary"
          :class="{ 'btn-primary--danger': ui.confirmState.danger }"
          type="button"
          @click="ui.settleConfirm(true)"
        >
          {{ ui.confirmState.confirmLabel }}
        </button>
      </div>
    </template>
  </BaseDialog>
</template>
