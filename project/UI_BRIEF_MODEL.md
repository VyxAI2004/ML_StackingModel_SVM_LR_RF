# UI Brief - Student Pass Model Dashboard

## Mục tiêu
Xây một giao diện dashboard để người xem không biết ML vẫn hiểu được:
- Nhập dữ liệu sinh viên một cách dễ dàng.
- Xem model dự đoán Pass/Fail như thế nào.
- Kéo slider hoặc sinh kịch bản để thấy output thay đổi ra sao.
- Trực quan hóa decision surface của model bằng 2D/3D.

## Bối cảnh model
Model đang dùng là stacking ensemble:
- Base models: SVM, Logistic Regression, Random Forest
- Final estimator: Logistic Regression
- Có `passthrough=True`
- Threshold lưu trong file model: khoảng `0.278`


### Bắt buộc cho demo UI
- `stacking_student_pass_model.joblib` - file model đã train, dùng cho prediction.
- `UI_BRIEF_MODEL.md` - brief này, để người gen UI hiểu yêu cầu.
- `test.ipynb` - notebook test prediction và sample simulation.

### Nên kèm nếu cần đối chiếu pipeline
- `stacking_svm_lr_xgb.ipynb` - notebook train gốc, để xem feature engineering và 3D visualization.

### Dữ liệu gốc nếu cần tái tạo baseline hoặc rebuild pipeline
- `studentInfo.csv`
- `studentAssessment.csv`
- `studentVle.csv`
- `assessments.csv`
- `courses.csv`
- `studentRegistration.csv`
- `vle.csv`

### Cấu trúc thư mục
```text
project/
  UI_BRIEF_MODEL.md
  stacking_student_pass_model.joblib
  test.ipynb
  stacking_svm_lr_rf.ipynb
  data/
    studentInfo.csv
    studentAssessment.csv
    studentVle.csv
    assessments.csv
    courses.csv
    studentRegistration.csv
    vle.csv
```

Nếu chỉ làm UI mà không retrain model, thì tối thiểu chỉ cần `UI_BRIEF_MODEL.md` + `stacking_student_pass_model.joblib`.

## Luồng UX đề xuất
1. Người dùng mở trang và thấy sẵn một baseline sample đã được fill tự động.
2. Người dùng có thể sửa tay bất kỳ ô nào.
3. Bấm `Run prediction` để xem xác suất Pass/Fail.
4. Có khu `Scenario Explorer` để kéo slider cho 1-2 feature hot.
5. Hệ thống sinh thêm nhiều mẫu biến thiên và cập nhật chart ngay.
6. Có 1 panel giải thích ngắn gọn vì sao model nghiêng về Pass hoặc Fail.

## Layout tổng quan
### 1) Header
- Tên dashboard rõ ràng, dễ hiểu.
- Một câu mô tả đơn giản kiểu:
  - "Ước lượng khả năng Pass dựa trên dữ liệu học tập và hành vi học online."
- Có badge nhỏ hiển thị:
  - model name
  - threshold hiện tại

### 2) Left Panel - Input
- Form nhập data tự điền sẵn từ baseline.
- Người dùng sửa tay từng ô nếu muốn.
- Nút:
  - `Fill from dataset`
  - `Reset baseline`
  - `Run prediction`
  - `Generate scenarios`

### 3) Center Panel - Result
- Thẻ lớn hiển thị:
  - Pass probability
  - Predicted label
  - Threshold
  - Confidence note
- Thanh progress hoặc gauge để diễn giải xác suất.

### 4) Right Panel - Explainability
- Chỉ hiển thị 3 đến 5 feature hot nhất.
- Có mô tả ngắn:
  - feature này đang kéo model lên
  - feature này đang kéo model xuống
- Nên có ranking thay đổi theo sample hiện tại.

### 5) Bottom Panel - Scenario Explorer
- Slider cho 1 hoặc 2 feature hot.
- Một bảng 20 mẫu biến thiên.
- Một chart cập nhật theo giá trị slider.
- Nếu chọn 2 feature thì nên dùng heatmap.
- Nếu chọn 1 feature thì nên dùng line chart.
- 3D chỉ nên là view phụ để demo.

## Raw features
Đây là dữ liệu đầu vào gốc từ CSV trước khi feature engineering.

### Từ `studentInfo.csv`
Các cột raw chính:
- `id_student`
- `gender`
- `region`
- `highest_education`
- `imd_band`
- `age_band`
- `num_of_prev_attempts`
- `studied_credits`
- `disability`
- `final_result`

### Từ `studentAssessment.csv`
Các cột raw được dùng trong pipeline:
- `id_student`
- `score`
- `is_banked`

### Từ `studentVle.csv`
Các cột raw được dùng trong pipeline:
- `id_student`
- `sum_click`
- `date`

## Feature engineering
Phần này cần được thể hiện rõ trong UI hoặc trong mô tả kỹ thuật, vì đây là thứ model thật sự dùng để dự đoán.

### 1) Target
- `pass_fail = 1` nếu `final_result` là `Pass` hoặc `Distinction`
- `pass_fail = 0` nếu là `Fail` hoặc `Withdrawn`

### 2) Demographic encoding
Các cột categorical được label encode:
- `gender_encoded`
- `region_encoded`
- `highest_education_encoded`
- `imd_band_encoded`
- `age_band_encoded`
- `disability_encoded`

### 3) Student profile features
- `has_prior_attempts = 1` nếu `num_of_prev_attempts > 0`, ngược lại `0`
- `studied_credits` được ép về int

### 4) Assessment features
Từ groupby theo `id_student` trên bảng `studentAssessment.csv`:
- `assessment_count` = count của `score`
- `assessment_mean_score` = mean của `score`
- `assessment_std_score` = std của `score` rồi fill 0 nếu thiếu
- `assessment_min_score` = min của `score`
- `assessment_max_score` = max của `score`
- `assessment_sum_score` = sum của `score`
- `assessment_banked_count` = sum của `is_banked`

### 5) VLE features
Từ groupby theo `id_student` trên bảng `studentVle.csv`:
- `total_clicks` = sum của `sum_click`
- `mean_clicks_per_day` = mean của `sum_click`
- `max_clicks_per_day` = max của `sum_click`
- `min_clicks_per_day` = min của `sum_click`
- `days_active` = count của `date`
- `weeks_of_engagement` = `(max(date) - min(date)) / 7`

## Feature list cuối cùng của model
Thứ tự feature đúng trong notebook train:
1. `num_of_prev_attempts`
2. `has_prior_attempts`
3. `studied_credits`
4. `gender_encoded`
5. `region_encoded`
6. `highest_education_encoded`
7. `age_band_encoded`
8. `imd_band_encoded`
9. `disability_encoded`
10. `assessment_count`
11. `assessment_mean_score`
12. `assessment_std_score`
13. `assessment_min_score`
14. `assessment_max_score`
15. `assessment_sum_score`
16. `assessment_banked_count`
17. `total_clicks`
18. `mean_clicks_per_day`
19. `max_clicks_per_day`
20. `min_clicks_per_day`
21. `days_active`
22. `weeks_of_engagement`

## Baseline data nên fill tự động
UI nên tự điền sẵn một baseline từ median của dataset hoặc từ một sample thật trong dataset.
Người dùng có thể sửa tay, nhưng không nên bắt họ nhập từ đầu.

## Scenario generation
Mục tiêu là cho người xem thấy model đổi ra sao khi feature thay đổi.

### Cách sinh mẫu
- Chọn 1-2 feature hot nhất.
- Giữ các feature còn lại cố định ở baseline.
- Sinh 20 mẫu biến thiên theo các mức ví dụ:
  - 0%
  - 5%
  - 10%
  - 20%
  - 50%
  - 100%
  - 200%
- Nếu cần mượt hơn, có thể chia đều theo 20 điểm trong một dải.

### Cách hiển thị
- 1 feature: line chart
- 2 features: heatmap
- 3D: surface/mesh nếu muốn demo đẹp, không nên là view chính

## 3D visualization
Nếu làm 3D, nên dựng theo kiểu:
- x = feature hot 1
- y = feature hot 2
- z = predicted Pass probability

Các điểm dữ liệu thực tế có thể overlay lên surface bằng màu Pass/Fail.

### Ghi chú quan trọng
- Với model hiện tại là stacking ensemble, surface này là response surface của model.

## Gợi ý feature hot để demo
Nên chọn các feature dễ hiểu với người không biết ML và đang có ảnh hưởng mạnh trong notebook:
- `assessment_mean_score`
- `assessment_sum_score`
- `total_clicks`
- `days_active`
- `weeks_of_engagement`
- `assessment_count`

Nếu cần 2 feature cho 3D/heatmap, ưu tiên:
- `assessment_mean_score` + `total_clicks`
- hoặc `weeks_of_engagement` + `assessment_sum_score`

## Copy text nên dùng trong UI
### Dễ hiểu cho non-ML users
- "Xác suất Pass ước tính"
- "Ngưỡng quyết định"
- "Dữ liệu đang nghiêng về Pass/Fail"
- "Feature đang ảnh hưởng mạnh nhất"
- "Thay đổi feature để xem model phản ứng"

### Tránh dùng
- "decision boundary" nếu không giải thích thêm
- "support vector hyperplane" nếu người xem là non-technical
- quá nhiều thuật ngữ ML trong cùng 1 màn hình

## Cách trình bày bảng scenario
Bảng nên có:
- sample name
- source hint
- feature được thay đổi
- Pass probability
- Predicted label
- gap to threshold

## Acceptance criteria cho UI
- Input form tự fill được
- Người dùng sửa tay được
- Dự đoán chạy được ngay trên baseline
- Có 20 scenario quanh feature hot
- Có chart phản ánh xu hướng khi slider thay đổi
- Có panel giải thích dễ hiểu
- Có 3D surface nếu cần demo trực quan
- Không làm người xem hiểu nhầm đây là SVM đơn lẻ

## Kết luận thiết kế
Khuyến nghị cuối cùng:
- Dùng dashboard 1 màn hình
- Baseline auto-fill + editable
- Scenario slider mượt
- Chart 2D là chính
- 3D là phần demo phụ
- Giải thích bằng ngôn ngữ đơn giản, không quá ML
- Tiếng Việt toàn bộ dự án
