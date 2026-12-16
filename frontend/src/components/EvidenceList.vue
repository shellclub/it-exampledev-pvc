<template>
  <div>
    <div v-if="!evidences.length" class="text-body-2 text-medium-emphasis py-2">
      {{ emptyText }}
    </div>
    <v-list v-else density="compact" class="py-0 bg-transparent">
      <v-list-item
        v-for="(e, i) in evidences"
        :key="e.id"
        class="px-0"
        :prepend-icon="iconOf(e)"
      >
        <v-list-item-title class="text-wrap text-body-2">
          <span class="text-medium-emphasis mr-1">{{ i + 1 }}.</span
          >{{ e.description || '(ไม่มีคำอธิบาย)' }}
        </v-list-item-title>
        <v-list-item-subtitle class="d-flex flex-wrap ga-2 mt-1">
          <a
            v-if="e.fileUrl"
            :href="e.fileUrl"
            target="_blank"
            rel="noopener"
            class="text-primary"
          >
            <v-icon icon="mdi-download" size="small" />
            {{ e.originalName || 'ไฟล์แนบ' }}
          </a>
          <a
            v-if="e.url"
            :href="e.url"
            target="_blank"
            rel="noopener noreferrer"
            class="text-primary text-truncate"
            style="max-width: 320px"
          >
            <v-icon icon="mdi-open-in-new" size="small" /> {{ e.url }}
          </a>
        </v-list-item-subtitle>
        <template v-if="editable" #append>
          <v-btn
            icon="mdi-pencil"
            size="x-small"
            variant="text"
            title="แก้ไข"
            @click="emit('edit', e)"
          />
          <v-btn
            icon="mdi-delete"
            size="x-small"
            variant="text"
            color="error"
            title="ลบ"
            @click="emit('delete', e)"
          />
        </template>
      </v-list-item>
    </v-list>
  </div>
</template>

<script setup>
defineProps({
  evidences: { type: Array, required: true },
  editable: Boolean,
  emptyText: { type: String, default: 'ยังไม่มีรายละเอียด/หลักฐาน' },
});
const emit = defineEmits(['edit', 'delete']);

function iconOf(e) {
  if (e.fileType === 'pdf') return 'mdi-file-pdf-box';
  if (e.fileType === 'image') return 'mdi-file-image';
  if (e.url) return 'mdi-link-variant';
  return 'mdi-text-box-outline';
}
</script>
