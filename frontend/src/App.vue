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
</style>
