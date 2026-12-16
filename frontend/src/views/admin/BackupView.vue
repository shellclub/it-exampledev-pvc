<template>
  <!-- สำรองและกู้คืนข้อมูล (โจทย์พิเศษ 8.3 / 8.4) -->
  <v-row>
    <v-col cols="12" md="6">
      <v-card class="h-100">
        <v-card-title
          ><v-icon
            icon="mdi-database-export"
            color="primary"
            class="mr-2"
          />สำรองข้อมูล (Backup)</v-card-title
        >
        <v-card-text>
          <p class="text-body-2 mb-4">
            ไฟล์สำรอง (.json) เก็บข้อมูลทุกตาราง ได้แก่ ผู้ใช้ รอบการประเมิน ตัวชี้วัด
            การมอบหมาย คะแนน และหลักฐาน พร้อมไฟล์ที่อัปโหลดและลายเซ็น
          </p>
          <v-checkbox
            v-model="includeFiles"
            label="รวมไฟล์หลักฐานและลายเซ็น (ไฟล์ใหญ่ขึ้น)"
            hide-details
            density="compact"
            class="mb-3"
          />
          <div class="d-flex flex-wrap ga-2">
            <v-btn
              color="primary"
              prepend-icon="mdi-download"
              :loading="downloading"
              @click="downloadNow"
              >ดาวน์โหลดไฟล์สำรอง</v-btn
            >
            <v-btn
              variant="tonal"
              prepend-icon="mdi-server"
              :loading="snapshotting"
              @click="createSnapshot"
              >สำรองเก็บไว้บนเซิร์ฟเวอร์</v-btn
            >
          </div>
        </v-card-text>
      </v-card>
    </v-col>

    <v-col cols="12" md="6">
      <v-card class="h-100">
        <v-card-title
          ><v-icon
            icon="mdi-database-import"
            color="warning"
            class="mr-2"
          />กู้คืนข้อมูล (Restore)</v-card-title
        >
        <v-card-text>
          <v-alert
            type="warning"
            variant="tonal"
            density="compact"
            class="mb-4"
          >
            ข้อมูลปัจจุบันทั้งหมดจะถูกแทนที่ด้วยข้อมูลในไฟล์
            ระบบจะสำรองข้อมูลปัจจุบันไว้บนเซิร์ฟเวอร์ให้อัตโนมัติก่อนกู้คืน
          </v-alert>
          <v-file-input
            v-model="restoreFile"
            accept=".json"
            label="เลือกไฟล์สำรอง (.json)"
            prepend-icon=""
            prepend-inner-icon="mdi-file-upload"
            show-size
            :error-messages="fileError"
            @update:model-value="preview"
          />
          <v-sheet
            v-if="previewInfo"
            border
            rounded
            class="pa-3 mb-3 text-body-2"
          >
            <div>
              <b>สร้างเมื่อ:</b> {{ formatDateTime(previewInfo.createdAt) }}
            </div>
            <div class="d-flex flex-wrap ga-2 mt-2">
              <v-chip
                v-for="(n, table) in previewInfo.counts"
                :key="table"
                size="small"
                variant="tonal"
                >{{ TABLE_LABELS[table] || table }} {{ n }}</v-chip
              >
              <v-chip size="small" variant="tonal" prepend-icon="mdi-paperclip"
                >ไฟล์ {{ previewInfo.fileCount }}</v-chip
              >
            </div>
          </v-sheet>
          <v-btn
            color="warning"
            prepend-icon="mdi-backup-restore"
            :disabled="!previewInfo"
            @click="askRestore({ type: 'upload' })"
            >กู้คืนจากไฟล์นี้</v-btn
          >
        </v-card-text>
      </v-card>
    </v-col>

    <v-col cols="12">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-history" class="mr-2" />ไฟล์สำรองบนเซิร์ฟเวอร์
          <v-spacer />
          <v-btn
            variant="text"
            icon="mdi-refresh"
            size="small"
            title="รีเฟรช"
            @click="loadSnapshots"
          />
        </v-card-title>
        <v-table density="comfortable">
          <thead>
            <tr>
              <th>ไฟล์</th>
              <th>ประเภท</th>
              <th>วันที่</th>
              <th class="text-end">ขนาด</th>
              <th class="text-end" />
            </tr>
          </thead>
          <tbody>
            <tr v-if="!snapshots.length">
              <td colspan="5" class="text-center text-medium-emphasis py-4">
                ยังไม่มีไฟล์สำรองบนเซิร์ฟเวอร์
              </td>
            </tr>
            <tr v-for="s in snapshots" :key="s.name">
              <td class="text-body-2">{{ s.name }}</td>
              <td>
                <v-chip
                  size="small"
                  :color="s.auto ? 'info' : 'primary'"
                  variant="tonal"
                  >{{ s.auto ? 'อัตโนมัติก่อนกู้คืน' : 'สำรองด้วยตนเอง' }}</v-chip
                >
              </td>
              <td class="text-no-wrap">{{ formatDateTime(s.createdAt) }}</td>
              <td class="text-end">{{ formatBytes(s.size) }}</td>
              <td class="text-end text-no-wrap">
                <v-btn
                  icon="mdi-download"
                  size="small"
                  variant="text"
                  title="ดาวน์โหลด"
                  @click="downloadSnapshot(s)"
                />
                <v-btn
                  icon="mdi-backup-restore"
                  size="small"
                  variant="text"
                  color="warning"
                  title="กู้คืน"
                  @click="askRestore({ type: 'snapshot', snapshot: s })"
                />
                <v-btn
                  icon="mdi-delete"
                  size="small"
                  variant="text"
                  color="error"
                  title="ลบ"
                  @click="askDelete(s)"
                />
              </td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </v-col>

    <!-- ยืนยันการกู้คืน: ต้องพิมพ์คำว่า "ยืนยัน" -->
    <v-dialog v-model="restoreDialog.open" max-width="480" persistent>
      <v-card>
        <v-card-title class="d-flex align-center"
          ><v-icon
            icon="mdi-alert"
            color="warning"
            class="mr-2"
          />ยืนยันการกู้คืนข้อมูล</v-card-title
        >
        <v-card-text>
          <p class="mb-3">
            ข้อมูลปัจจุบันจะถูกแทนที่ด้วย
            <b>{{
              restoreDialog.type === 'upload'
                ? 'ไฟล์ที่เลือก'
                : restoreDialog.snapshot?.name
            }}</b>
          </p>
          <v-text-field
            v-model="restoreDialog.confirmText"
            label='พิมพ์คำว่า "ยืนยัน" เพื่อดำเนินการ'
            autofocus
            hide-details
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            :disabled="restoreDialog.loading"
            @click="restoreDialog.open = false"
            >ยกเลิก</v-btn
          >
          <v-btn
            color="warning"
            variant="flat"
            :loading="restoreDialog.loading"
            :disabled="restoreDialog.confirmText !== 'ยืนยัน'"
            @click="doRestore"
            >กู้คืน</v-btn
          >
        </v-card-actions>
      </v-card>
    </v-dialog>

    <ConfirmDialog
      v-model="deleteDialog.open"
      title="ลบไฟล์สำรอง"
      confirm-text="ลบ"
      :loading="deleteDialog.loading"
      @confirm="doDelete"
    >
      ต้องการลบ <b>{{ deleteDialog.snapshot?.name }}</b> ใช่หรือไม่?
    </ConfirmDialog>
  </v-row>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import api, { errorMessage } from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { usePeriodStore } from '@/stores/period';
import { useUiStore } from '@/stores/ui';
import { formatDateTime } from '@/utils/format';
import {
  blobErrorMessage,
  downloadFromApi,
  formatBytes,
} from '@/utils/download';
import ConfirmDialog from '@/components/ConfirmDialog.vue';

const ui = useUiStore();
const auth = useAuthStore();
const periods = usePeriodStore();
const router = useRouter();

const TABLE_LABELS = {
  users: 'ผู้ใช้',
  evaluation_periods: 'รอบ',
  topics: 'หัวข้อ',
  indicators: 'ตัวชี้วัด',
  assignments: 'มอบหมาย',
  self_assessments: 'ประเมินตนเอง',
  evidences: 'หลักฐาน',
  evaluator_scores: 'คะแนนกรรมการ',
};

const includeFiles = ref(true);
const downloading = ref(false);
const snapshotting = ref(false);
const snapshots = ref([]);

async function loadSnapshots() {
  try {
    snapshots.value = (await api.get('/backup/snapshots')).data.data;
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  }
}
onMounted(loadSnapshots);

async function downloadNow() {
  downloading.value = true;
  try {
    const name = await downloadFromApi('/backup', {
      params: { files: includeFiles.value ? '1' : '0' },
      fallbackName: 'eval-backup.json',
    });
    ui.notify(`ดาวน์โหลด ${name} แล้ว`);
  } catch (err) {
    ui.notify(await blobErrorMessage(err), 'error');
  } finally {
    downloading.value = false;
  }
}

async function createSnapshot() {
  snapshotting.value = true;
  try {
    const res = await api.post('/backup/snapshots');
    ui.notify(`สำรองแล้ว: ${res.data.data.name}`);
    loadSnapshots();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    snapshotting.value = false;
  }
}

async function downloadSnapshot(s) {
  try {
    await downloadFromApi(`/backup/snapshots/${s.name}`, {
      fallbackName: s.name,
    });
  } catch (err) {
    ui.notify(await blobErrorMessage(err), 'error');
  }
}

// ───── ตรวจไฟล์ก่อนกู้คืน (ฝั่งเบราว์เซอร์) — backend ตรวจละเอียดอีกชั้น ─────
const restoreFile = ref(null);
const fileError = ref('');
const previewInfo = ref(null);
const pickedFile = () =>
  (Array.isArray(restoreFile.value)
    ? restoreFile.value[0]
    : restoreFile.value) || null;

async function preview() {
  fileError.value = '';
  previewInfo.value = null;
  const file = pickedFile();
  if (!file) return;
  try {
    const json = JSON.parse(await file.text());
    if (json.app !== 'eval-system' || !json.tables)
      throw new Error('ไม่ใช่ไฟล์สำรองของระบบนี้');
    previewInfo.value = {
      createdAt: json.createdAt,
      counts:
        json.counts ||
        Object.fromEntries(
          Object.entries(json.tables).map(([k, v]) => [k, v.length])
        ),
      fileCount: Object.keys(json.files || {}).length,
    };
  } catch (err) {
    fileError.value =
      err instanceof SyntaxError ? 'ไฟล์ไม่ใช่ JSON ที่ถูกต้อง' : err.message;
  }
}

const restoreDialog = reactive({
  open: false,
  type: '',
  snapshot: null,
  confirmText: '',
  loading: false,
});
function askRestore(opts) {
  Object.assign(restoreDialog, {
    open: true,
    confirmText: '',
    loading: false,
    snapshot: null,
    ...opts,
  });
}

async function doRestore() {
  restoreDialog.loading = true;
  try {
    let res;
    if (restoreDialog.type === 'upload') {
      const body = new FormData();
      body.append('file', pickedFile());
      res = await api.post('/backup/restore', body);
    } else {
      res = await api.post(
        `/backup/snapshots/${restoreDialog.snapshot.name}/restore`
      );
    }
    restoreDialog.open = false;
    ui.notify(`กู้คืนเรียบร้อย (สำรองข้อมูลเดิมไว้ที่ ${res.data.data.safetySnapshot})`);
    restoreFile.value = null;
    previewInfo.value = null;
    loadSnapshots();
    await periods.load();
    // บัญชีของเราอาจไม่มีในข้อมูลที่กู้คืน → ตรวจสิทธิ์ใหม่
    try {
      await auth.fetchMe();
    } catch {
      auth.logout();
      router.push({ name: 'login' });
    }
  } catch (err) {
    const details = err.response?.data?.errors
      ?.map(e => e.message)
      .slice(0, 3)
      .join(' • ');
    ui.notify(
      details ? `${errorMessage(err)}: ${details}` : errorMessage(err),
      'error'
    );
  } finally {
    restoreDialog.loading = false;
  }
}

const deleteDialog = reactive({ open: false, snapshot: null, loading: false });
function askDelete(snapshot) {
  Object.assign(deleteDialog, { open: true, snapshot, loading: false });
}
async function doDelete() {
  deleteDialog.loading = true;
  try {
    await api.delete(`/backup/snapshots/${deleteDialog.snapshot.name}`);
    deleteDialog.open = false;
    loadSnapshots();
  } catch (err) {
    ui.notify(errorMessage(err), 'error');
  } finally {
    deleteDialog.loading = false;
  }
}
</script>
