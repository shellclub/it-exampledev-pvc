<template>
  <v-card>
    <v-card-title class="d-flex flex-wrap align-center ga-2 pt-4">
      <v-icon icon="mdi-account-group" color="primary" />
      <span>ผู้ใช้งานทั้งหมด</span>
      <v-spacer />
      <v-btn
        color="primary"
        prepend-icon="mdi-account-plus"
        @click="openForm(null)"
        >เพิ่มผู้ใช้งาน</v-btn
      >
    </v-card-title>

    <v-card-text>
      <v-row dense>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            v-model="search"
            label="ค้นหา ชื่อ / อีเมล / แผนก"
            prepend-inner-icon="mdi-magnify"
            clearable
            hide-details
          />
        </v-col>
        <v-col cols="12" sm="6" md="3">
          <v-select
            v-model="roleFilter"
            :items="ROLE_OPTIONS"
            label="บทบาท"
            clearable
            hide-details
          />
        </v-col>
      </v-row>
    </v-card-text>

    <!-- ดึงข้อมูลทีละหน้าจาก API (server-side pagination) -->
    <v-data-table-server
      mobile-breakpoint="sm"
      v-model:items-per-page="itemsPerPage"
      v-model:page="page"
      :headers="headers"
      :items="users"
      :items-length="total"
      :loading="loading"
      :items-per-page-options="[10, 20, 50]"
      no-data-text="ไม่พบผู้ใช้งาน"
      loading-text="กำลังโหลด..."
      @update:options="loadUsers"
    >
      <template #[`item.fullName`]="{ item }">
        <div class="font-weight-medium">{{ item.fullName }}</div>
        <div class="text-caption text-medium-emphasis">{{ item.email }}</div>
      </template>
      <template #[`item.role`]="{ item }">
        <v-chip
          :color="ROLES[item.role].color"
          size="small"
          :prepend-icon="ROLES[item.role].icon"
        >
          {{ ROLES[item.role].label }}
        </v-chip>
      </template>
      <template #[`item.mustChangePassword`]="{ item }">
        <v-chip
          v-if="item.mustChangePassword"
          color="warning"
          size="small"
          variant="tonal"
          >รอเปลี่ยนรหัส</v-chip
        >
        <v-chip v-else color="success" size="small" variant="tonal"
          >ใช้งานแล้ว</v-chip
        >
      </template>
      <template #[`item.actions`]="{ item }">
        <div class="d-flex justify-end">
          <v-btn
            icon="mdi-pencil"
            variant="text"
            size="small"
            title="แก้ไข"
            @click="openForm(item)"
          />
          <v-btn
            icon="mdi-lock-reset"
            variant="text"
            size="small"
            color="warning"
            title="รีเซ็ตรหัสผ่าน"
            :disabled="item.id === auth.user?.id"
            @click="confirmAction('reset', item)"
          />
          <v-btn
            icon="mdi-delete"
            variant="text"
            size="small"
            color="error"
            title="ลบ"
            :disabled="item.id === auth.user?.id"
            @click="confirmAction('delete', item)"
          />
        </div>
      </template>
    </v-data-table-server>
  </v-card>

  <UserFormDialog v-model="formOpen" :user="editingUser" @saved="reload" />

  <!-- ยืนยันการลบ / รีเซ็ตรหัสผ่าน -->
  <v-dialog v-model="confirm.open" max-width="440">
    <v-card>
      <v-card-title>{{
        confirm.type === 'delete' ? 'ยืนยันการลบผู้ใช้' : 'ยืนยันการรีเซ็ตรหัสผ่าน'
      }}</v-card-title>
      <v-card-text>
        <template v-if="confirm.type === 'delete'">
          ต้องการลบ <b>{{ confirm.user?.fullName }}</b> ใช่หรือไม่?
          ข้อมูลการประเมินที่เกี่ยวข้องจะถูกลบด้วย
        </template>
        <template v-else>
          ระบบจะสร้างรหัสผ่านชั่วคราวให้
          <b>{{ confirm.user?.fullName }}</b> และบังคับเปลี่ยนเมื่อเข้าสู่ระบบครั้งถัดไป
        </template>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="confirm.open = false">ยกเลิก</v-btn>
        <v-btn
          :color="confirm.type === 'delete' ? 'error' : 'warning'"
          variant="flat"
          :loading="confirm.loading"
          @click="runAction"
        >
          ยืนยัน
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- แสดงรหัสผ่านชั่วคราวหลังรีเซ็ต -->
  <v-dialog v-model="tempPassword.open" max-width="440">
    <v-card>
      <v-card-title
        ><v-icon
          icon="mdi-key"
          color="warning"
          class="mr-2"
        />รหัสผ่านชั่วคราว</v-card-title
      >
      <v-card-text>
        แจ้งรหัสผ่านนี้ให้ <b>{{ tempPassword.email }}</b>
        <v-sheet
          color="grey-lighten-4"
          rounded
          class="pa-3 mt-3 text-h6 text-center font-weight-bold"
        >
          {{ tempPassword.value }}
        </v-sheet>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn color="primary" variant="flat" @click="tempPassword.open = false"
          >ปิด</v-btn
        >
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import api, { errorMessage } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { ROLES, ROLE_OPTIONS } from '@/utils/labels';
import UserFormDialog from '@/components/UserFormDialog.vue';

const auth = useAuthStore();
const ui = useUiStore();

const headers = [
  { title: 'ชื่อ-นามสกุล', key: 'fullName', sortable: false },
  { title: 'ตำแหน่ง', key: 'position', sortable: false },
  { title: 'แผนก', key: 'department', sortable: false },
  { title: 'บทบาท', key: 'role', sortable: false },
  { title: 'สถานะ', key: 'mustChangePassword', sortable: false },
  { title: '', key: 'actions', sortable: false, align: 'end' },
];

const users = ref([]);
const total = ref(0);
const loading = ref(false);
const page = ref(1);
const itemsPerPage = ref(10);
const search = ref('');
const roleFilter = ref(null);

async function loadUsers() {
  loading.value = true;
  try {
    const { data } = await api.get('/users', {
      params: {
        page: page.value,
        limit: itemsPerPage.value,
        role: roleFilter.value || undefined,
        search: search.value || undefined,
      },
    });
    users.value = data.data.items;
    total.value = data.data.pagination.total;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    loading.value = false;
  }
}

function reload() {
  page.value = 1;
  loadUsers();
}

// ค้นหาแบบหน่วงเวลา 400ms (ไม่ยิง API ทุกตัวอักษร)
let timer;
watch(search, () => {
  clearTimeout(timer);
  timer = setTimeout(reload, 400);
});
watch(roleFilter, reload);

// ฟอร์มเพิ่ม/แก้ไข
const formOpen = ref(false);
const editingUser = ref(null);
function openForm(user) {
  editingUser.value = user;
  formOpen.value = true;
}

// ยืนยันลบ / รีเซ็ต
const confirm = reactive({ open: false, type: '', user: null, loading: false });
const tempPassword = reactive({ open: false, email: '', value: '' });

function confirmAction(type, user) {
  Object.assign(confirm, { open: true, type, user, loading: false });
}

async function runAction() {
  confirm.loading = true;
  try {
    if (confirm.type === 'delete') {
      await api.delete(`/users/${confirm.user.id}`);
      ui.notify('ลบผู้ใช้งานแล้ว');
      loadUsers();
    } else {
      const { data } = await api.put(
        `/users/${confirm.user.id}/reset-password`
      );
      Object.assign(tempPassword, {
        open: true,
        email: data.data.email,
        value: data.data.tempPassword,
      });
      loadUsers();
    }
    confirm.open = false;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    confirm.loading = false;
  }
}
</script>
