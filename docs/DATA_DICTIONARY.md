# TỪ ĐIỂN DỮ LIỆU (DATA DICTIONARY)

| Sheet | Cột chính | Ghi chú / Ràng buộc |
| :--- | :--- | :--- |
| `USERS` | `id`, `email`, `member_id`, `role_code`, `is_active`, `last_login_at` | Unique `email`. Allowlist OAuth |
| `MEMBERS` | `id`, `code`, `full_name`, `position`, `group`, `phone`, `avatar_file_id`, `status` | `group`: DCS / Field / Leader |
| `ROLES` | `id`, `role_code`, `module_code`, `can_view`, `can_create`, `can_edit`, `can_delete`, `can_approve`, `can_export` | Boolean `TRUE/FALSE` |
| `ACTIVITIES` | `id`, `module` (`OPS`/`UNION`/`COMPLIANCE`), `activity_date`, `member_id`, `type_id`, `title`, `detail`, `result`, `raw_score`, `weight_factor`, `comment`, `evidence_file_ids`, `reviewer_id`, `approval_status`, `is_violation`, `severity` | `approval_status`: `PENDING`/`APPROVED`/`REJECTED` |
| `ACTIVITY_TYPES` | `id`, `module`, `name`, `default_weight`, `max_score`, `is_active` | Dùng tính điểm gia quyền |
| `TASKS` | `id`, `title`, `description`, `expected_result`, `assignee_ids`, `assigner_id`, `start_date`, `due_date`, `priority`, `progress_pct`, `status`, `score`, `evidence_file_ids` | `assignee_ids`: JSON array UUID |
| `TRAINING` | `id`, `training_date`, `category`, `trainer_id`, `trainee_ids`, `topic`, `duration_hours`, `result`, `score`, `doc_file_ids`, `approval_status` | 6 nhóm đào tạo |
| `EQUIPMENT` | `id`, `check_date`, `tag_no`, `equipment_name`, `location`, `member_id`, `check_content`, `condition`, `abnormality`, `action_taken`, `recommendation`, `before_file_ids`, `after_file_ids`, `score`, `approval_status` | Index tìm kiếm theo `tag_no` |
| `IDEAS` | `id`, `proposer_id`, `proposed_date`, `title`, `problem`, `solution`, `expected_impact`, `actual_impact`, `impl_status`, `evidence_file_ids`, `score`, `approval_status` | 6 trạng thái triển khai |
| `EVENTS` | `id`, `title`, `start_at`, `end_at`, `location`, `host_id`, `participant_ids`, `content`, `note`, `attachment_ids` | Hiển thị Calendar & List |
| `FEEDBACK` | `id`, `sender_id`, `category`, `content`, `visibility` (`PUBLIC`/`ADMIN_ONLY`), `status`, `admin_reply`, `resolved_at` | Lọc theo `visibility` ở Backend |
| `REWARDS` | `id`, `period_type`, `period_value`, `member_id`, `total_score`, `grade`, `reason`, `highlight`, `proposer_id`, `approver_id`, `status` | `grade` lấy từ `SCORING_CONFIG` |
| `PHOTOS` | `id`, `album`, `title`, `drive_file_id`, `mime_type`, `size_bytes`, `folder_id`, `uploaded_by`, `taken_date` | Không lưu Base64 |
| `DOCUMENTS` | `id`, `category`, `title`, `version`, `drive_file_id`, `mime_type`, `size_bytes`, `folder_id`, `note`, `uploaded_by` | Hỗ trợ PDF, DOCX, XLSX, PPTX |
| `NOTES` | `id`, `title`, `content`, `category`, `priority`, `remind_at`, `status`, `created_by` | Chỉ `ADMIN` truy cập API |
| `SCORING_CONFIG` | `id`, `period_key`, `w_ops`, `w_train`, `w_equip`, `w_task`, `w_comp`, `w_idea`, `w_union`, `grade_thresholds_json`, `min_criteria_required`, `is_locked` | Không hardcode ngưỡng trong code |
| `MONTHLY_SCORES` | `id`, `period_key`, `member_id`, `v_score`, `d_score`, `c_score`, `n_score`, `k_score`, `y_score`, `union_score`, `total_score`, `grade`, `config_id`, `is_locked` | Snapshot khi khóa kỳ |
| `AUDIT_LOG` | `id`, `timestamp`, `actor_email`, `action`, `module`, `record_id`, `before_json`, `after_json`, `ip_address` | Append-only |
| `NOTIFICATIONS` | `id`, `user_id`, `title`, `message`, `type`, `link`, `is_read`, `created_at` | Cảnh báo duyệt/quá hạn |