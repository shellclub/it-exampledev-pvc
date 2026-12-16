/**
 * โครงสร้างแบบประเมิน: รอบการประเมิน / หัวข้อ / ตัวชี้วัด
 * อ่าน (GET) ได้ทุกบทบาทที่ login แล้ว — เพิ่ม/แก้/ลบ เฉพาะฝ่ายบุคลากร
 */
const express = require('express');
const controller = require('../controllers/periodController');
const { authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const v = require('../validators/evaluationValidators');

const admin = authorize('admin');

const periods = express.Router();
periods.get('/', asyncHandler(controller.listPeriods));
periods.get('/:id', validate(v.idRules), asyncHandler(controller.getPeriod));
periods.post('/', admin, validate(v.createPeriodRules), asyncHandler(controller.createPeriod));
periods.put('/:id', admin, validate(v.updatePeriodRules), asyncHandler(controller.updatePeriod));
periods.delete('/:id', admin, validate(v.idRules), asyncHandler(controller.deletePeriod));

const topics = express.Router();
topics.post('/', admin, validate(v.createTopicRules), asyncHandler(controller.createTopic));
topics.put('/:id', admin, validate(v.updateTopicRules), asyncHandler(controller.updateTopic));
topics.delete('/:id', admin, validate(v.idRules), asyncHandler(controller.deleteTopic));

const indicators = express.Router();
indicators.get('/', validate(v.listIndicatorRules), asyncHandler(controller.listIndicators));
indicators.post('/', admin, validate(v.createIndicatorRules), asyncHandler(controller.createIndicator));
indicators.put('/:id', admin, validate(v.updateIndicatorRules), asyncHandler(controller.updateIndicator));
indicators.delete('/:id', admin, validate(v.idRules), asyncHandler(controller.deleteIndicator));

module.exports = { periods, topics, indicators };
