<template>
  <v-app>
    <router-view />

    <v-snackbar
      v-model="ui.snackbar.show"
      :color="ui.snackbar.color"
      location="top right"
      timeout="3500"
    >
      {{ ui.snackbar.text }}
      <template #actions>
        <v-btn
          variant="text"
          icon="mdi-close"
          @click="ui.snackbar.show = false"
        />
      </template>
    </v-snackbar>
  </v-app>
</template>

<script setup>
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
</script>

<style>
html,
body {
  font-family: 'Sarabun', 'Noto Sans Thai', 'Leelawadee UI', Tahoma, sans-serif;
}
.v-application {
  background: rgb(var(--v-theme-background));
}

/* สั่งพิมพ์ / บันทึกเป็น PDF: ซ่อนเมนูและปุ่ม เหลือเฉพาะเนื้อหา */
@media print {
  @page {
    size: A4;
    margin: 12mm;
  }
  .v-navigation-drawer,
  .v-app-bar,
  .v-snackbar,
  .no-print {
    display: none !important;
  }
  .v-main {
    padding: 0 !important;
  }
  .v-application,
  .v-container {
    background: white !important;
    padding: 0 !important;
  }
  .print-flat {
    box-shadow: none !important;
    border: none !important;
    padding: 0 !important;
  }
  body {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
</style>
