<template>
  <v-main>
    <v-container class="fill-height">
      <v-row justify="center">
        <v-col cols="12" sm="8" md="6" class="text-center">
          <v-icon
            icon="mdi-map-marker-question-outline"
            size="80"
            color="secondary"
          />
          <h1 class="text-h4 my-4">ไม่พบหน้าที่ต้องการ (404)</h1>
          <v-btn color="primary" :to="{ name: 'dashboard' }">กลับหน้าหลัก</v-btn>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>
