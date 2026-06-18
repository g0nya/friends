"use strict";
// Shared contracts between web and api. Single source of truth for enums/DTO shapes.
Object.defineProperty(exports, "__esModule", { value: true });
exports.PARTICIPANT_STATUS = exports.EVENT_STATUS = exports.EVENT_PRIVACY = exports.EVENT_CATEGORIES = exports.LANGUAGES = void 0;
exports.LANGUAGES = [
    'ENGLISH',
    'RUSSIAN',
    'CHINESE',
    'ARABIC',
    'SPANISH',
    'FRENCH',
    'GERMAN',
    'PORTUGUESE',
    'HINDI',
    'JAPANESE',
    'KOREAN',
    'TURKISH',
    'OTHER',
];
exports.EVENT_CATEGORIES = [
    'NETWORKING',
    'LANGUAGE_EXCHANGE',
    'SPORTS',
    'HIKING',
    'FOOD',
    'NIGHTLIFE',
    'BUSINESS',
    'CULTURE',
    'TOURISM',
    'STUDY',
    'OTHER',
];
exports.EVENT_PRIVACY = ['PUBLIC', 'REQUEST_ACCESS', 'PRIVATE'];
exports.EVENT_STATUS = ['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED'];
exports.PARTICIPANT_STATUS = [
    'INVITED',
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELLED',
    'REMOVED',
];
//# sourceMappingURL=index.js.map