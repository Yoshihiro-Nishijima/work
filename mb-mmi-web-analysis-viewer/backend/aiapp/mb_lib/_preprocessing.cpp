#include <nanobind/nanobind.h>
#include <nanobind/stl/filesystem.h>
#include <nanobind/stl/optional.h>
#include <nanobind/stl/string.h>
#include <nanobind/stl/tuple.h>

namespace nb = nanobind;

namespace {

namespace d2db {

struct AI_AIL_CRT {
  double magx_coeff = 1.0;
  double magy_coeff = 1.0;
  double rot_coeff = 0.0;
  int matching_area = -1;
};
static_assert(std::is_trivially_copyable<AI_AIL_CRT>::value);
static_assert(std::is_standard_layout<AI_AIL_CRT>::value);

extern "C" int ai_preprocess_training_D2AI(
    // (O)リターンコード 0:正常終了
    int mode,                   // 学習前処理実行ﾓｰﾄﾞ
    const char* file_sem_image, // 前処理対象SEM画像ﾊﾟｽ
    const char* file_design,    // 前処理対象Polyﾌｧｲﾙﾊﾟｽ
    const char* file_matching_result, // 前処理対象Matﾌｧｲﾙﾊﾟｽ
    const AI_AIL_CRT* ail_crt,        // 補正係数構造体
    int kernel_size, // ｶﾞｳｽﾌｨﾙﾀ-ｶｰﾈﾙｻｲｽﾞ
    int shade_num,   // シェーディング強度
    const char* crtbrt_model, // 画像間輝度補正平均像作成ﾓﾃﾞﾙﾊﾟｽ
    short crlcol_area, // 画像間輝度補正分割領域(0入力ならデフォルト1024使用)
    short crtcol_th, // 画像間輝度補正閾値(0入力ならデフォルト95%使用)
    const char* file_output_image, // 前処理実行画像出力先ﾊﾟｽ
    const char* file_fill_image,   // Fill画像出力先ﾊﾟｽ
    const char* output_dir,        // 出力ディレクトリ
    int* num_div                   // 分割後画像数
);

enum class PreprocessingMode {
  SHADING = 0x01,
  FILL_CREATION = 0x02,
  GAUSS = 0x04,
  DYADIC = 0x08,
  // CONDITION_LOAD = 0x10,
  BRIGHTNESS_CORRECTION = 0x20,
  IMAGE_SAVE = 0x40,
  DIVISION_SAVE = 0x80,
};

class DivisionImageIterator {
public:
  DivisionImageIterator(
      const std::string& division_image_prefix,
      const std::optional<std::filesystem::path>& division_images_dir,
      const std::optional<int> num_divisions)
      : num_divisions(num_divisions ? num_divisions.value() : 0) {
    if (!num_divisions) {
      return;
    }

    if (division_images_dir) {
      this->division_image_prefix =
          std::move(division_images_dir.value() / division_image_prefix);
    } else {
      this->division_image_prefix = division_image_prefix;
    }
  }
  DivisionImageIterator(const DivisionImageIterator&) = delete;
  DivisionImageIterator(DivisionImageIterator&&) noexcept = default;

  [[nodiscard]] std::tuple<std::filesystem::path, std::filesystem::path> next();

private:
  int n = 1;
  const int num_divisions;
  std::string division_image_prefix{};
};

std::tuple<std::filesystem::path, std::filesystem::path>
DivisionImageIterator::next() {
  if (n > num_divisions) {
    throw nb::stop_iteration();
  }

  std::string name(division_image_prefix);
  char no[13];

  name.append(no, std::sprintf(no, "_%04d", n));
  ++n;

  std::string sem(name);

  return {std::move(sem.append(".tif", 4)),
          std::move(name.append("_d.tif", 6))};
}

class PreprocessingResult {
public:
  PreprocessingResult(
      int mode, int code, std::filesystem::path design_path,
      std::filesystem::path matching_result_path,
      std::string division_image_prefix,
      std::optional<std::filesystem::path> division_images_dir = std::nullopt,
      std::optional<int> num_divisions = std::nullopt,
      std::optional<std::filesystem::path> output_image_path = std::nullopt,
      std::optional<std::filesystem::path> fill_image_path =
          std::nullopt) noexcept
      : mode(mode), code(code), num_divisions(num_divisions),
        division_image_prefix_(std::move(division_image_prefix)),
        design_path_(std::move(design_path)),
        matching_result_path_(std::move(matching_result_path)),
        division_images_dir_(std::move(division_images_dir)),
        output_image_path_(std::move(output_image_path)),
        fill_image_path_(std::move(fill_image_path)) {}
  PreprocessingResult(const PreprocessingResult&) = delete;
  PreprocessingResult(PreprocessingResult&&) noexcept = default;

  [[nodiscard]] bool is_success() const noexcept;
  [[nodiscard]] bool is_error() const noexcept;
  [[nodiscard]] const char* error_message() const noexcept;

  [[nodiscard]] const std::filesystem::path& design_path() const noexcept;
  [[nodiscard]] const std::filesystem::path&
  matching_result_path() const noexcept;
  [[nodiscard]] const std::optional<std::filesystem::path>&
  output_image_path() const noexcept;
  [[nodiscard]] const std::optional<std::filesystem::path>&
  fill_image_path() const noexcept;
  [[nodiscard]] const std::optional<std::filesystem::path>&
  division_images_dir() const noexcept;
  [[nodiscard]] DivisionImageIterator division_images() const;

  const int mode;
  const int code;
  const std::optional<int> num_divisions;

private:
  std::string division_image_prefix_;
  std::filesystem::path design_path_;
  std::filesystem::path matching_result_path_;
  std::optional<std::filesystem::path> division_images_dir_;
  std::optional<std::filesystem::path> output_image_path_;
  std::optional<std::filesystem::path> fill_image_path_;
};

bool PreprocessingResult::is_success() const noexcept { return code == 0; }

bool PreprocessingResult::is_error() const noexcept { return code != 0; }

const char* PreprocessingResult::error_message() const noexcept {
  switch (code) {
  case 0:
    return nullptr;
  case 1024:
    return "Failed to allocate memory.";
  case 1025:
    return "Invalid training pre-process parameters.";
  case 1026:
    return "Failed to load inspection image.";
  case 1027:
    return "Failed to load design image.";
  case 1028:
    return "Failed to load matching result.";
  case 1029:
    return "Failed to shade correction.";
  case 1030:
    return "Failed to save inspection image.";
  case 1031:
    return "Failed to create fill image.";
  case 1032:
    return "Failed to apply Gaussian Filter.";
  case 1033:
    return "Failed to load condition file.";
  case 1034:
    return "Failed to apply dyadic.";
  case 1035:
    return "Failed to correct brightness.";
  case 1040:
    return "Occurred system error.";
  default:
    return "Unexpected Error.";
  }
}

const std::filesystem::path& PreprocessingResult::design_path() const noexcept {
  return design_path_;
}

const std::filesystem::path&
PreprocessingResult::matching_result_path() const noexcept {
  return matching_result_path_;
}

const std::optional<std::filesystem::path>&
PreprocessingResult::output_image_path() const noexcept {
  return output_image_path_;
}

const std::optional<std::filesystem::path>&
PreprocessingResult::fill_image_path() const noexcept {
  return fill_image_path_;
}

const std::optional<std::filesystem::path>&
PreprocessingResult::division_images_dir() const noexcept {
  return division_images_dir_;
}

DivisionImageIterator PreprocessingResult::division_images() const {
  return {division_image_prefix_, division_images_dir_, num_divisions};
}

class Preprocessor {
public:
  Preprocessor(bool shading_exec, int shading_level, bool gauss_exec,
               int gauss_kernel, bool dyadic_exec, short crtbrt_area = 0,
               short crtbrt_th = 0) noexcept
      : mode_(mode_bitflags(shading_exec, gauss_exec, dyadic_exec)),
        shading_level(shading_level), gauss_kernel(gauss_kernel),
        brightness_correction_area_(crtbrt_area),
        brightness_correction_threshold_(crtbrt_th) {}
  Preprocessor(const Preprocessor&) = delete;

  [[nodiscard]] PreprocessingResult
  run1st(const std::filesystem::path& sem_image_path,
         std::filesystem::path design_path,
         std::filesystem::path matching_result_path,
         std::filesystem::path output_image_path,
         std::filesystem::path fill_image_path,
         const AI_AIL_CRT& correction_coefficient,
         std::optional<std::filesystem::path> division_images_dir =
             std::nullopt) const;

  [[nodiscard]] PreprocessingResult
  run2nd(const std::filesystem::path& sem_image_path,
         std::filesystem::path design_path,
         std::filesystem::path matching_result_path,
         const std::filesystem::path& brightness_correction_model,
         const std::filesystem::path& division_image_prefix,
         std::filesystem::path division_images_dir) const;

private:
  int run(int& mode, const std::filesystem::path& sem_image_path,
          const std::filesystem::path& design_path,
          const std::filesystem::path& matching_result_path,
          const std::filesystem::path& output_image_path,
          const char* fill_image_path, const AI_AIL_CRT& ail_crt,
          const char* division_images_dir = nullptr,
          int* num_divisions = nullptr,
          const char* brightness_correction_model = nullptr) const noexcept;

  const int mode_;
  const int shading_level;
  const int gauss_kernel;
  const short brightness_correction_area_;
  const short brightness_correction_threshold_;

  static int mode_bitflags(bool shading_exec, bool gauss_exec,
                           bool dyadic_exec) noexcept {
    int mode = static_cast<int>(PreprocessingMode::FILL_CREATION);

    if (shading_exec) {
      mode |= static_cast<int>(PreprocessingMode::SHADING);
    }

    if (gauss_exec) {
      mode |= static_cast<int>(PreprocessingMode::GAUSS);
    }

    if (dyadic_exec) {
      mode |= static_cast<int>(PreprocessingMode::DYADIC);
    }

    return mode;
  }
};

PreprocessingResult Preprocessor::run1st(
    const std::filesystem::path& sem_image_path,
    std::filesystem::path design_path,
    std::filesystem::path matching_result_path,
    std::filesystem::path output_image_path,
    std::filesystem::path fill_image_path,
    const AI_AIL_CRT& correction_coefficient,
    std::optional<std::filesystem::path> division_images_dir) const {
  int mode = mode_ | static_cast<int>(PreprocessingMode::IMAGE_SAVE);
  int num_divisions = 0;
  std::string division_image_prefix;
  const char* division_images_dir_p = nullptr;
  int* num_divisions_p = nullptr;

  if (division_images_dir) {
    mode |= static_cast<int>(PreprocessingMode::DIVISION_SAVE);
    division_image_prefix = std::move(output_image_path.stem());
    division_images_dir_p = division_images_dir.value().c_str();
    num_divisions_p = &num_divisions;
  }

  const int code =
      run(mode, sem_image_path, design_path, matching_result_path,
          output_image_path, fill_image_path.c_str(), correction_coefficient,
          division_images_dir_p, num_divisions_p);

  return {mode,
          code,
          std::move(design_path),
          std::move(matching_result_path),
          std::move(division_image_prefix),
          std::move(division_images_dir),
          num_divisions,
          std::move(output_image_path),
          std::move(fill_image_path)};
}

PreprocessingResult
Preprocessor::run2nd(const std::filesystem::path& sem_image_path,
                     std::filesystem::path design_path,
                     std::filesystem::path matching_result_path,
                     const std::filesystem::path& brightness_correction_model,
                     const std::filesystem::path& division_image_prefix,
                     std::filesystem::path division_images_dir) const {
  int mode = (mode_ | static_cast<int>(PreprocessingMode::DIVISION_SAVE)) &
             ~(static_cast<int>(PreprocessingMode::SHADING) |
               static_cast<int>(PreprocessingMode::GAUSS) |
               static_cast<int>(PreprocessingMode::DYADIC));
  int num_divisions = 0;
  const int code =
      run(mode, sem_image_path, design_path, matching_result_path,
          division_image_prefix,
          "/tmp", // 必要ないはずだが、1文字以上渡さないとエラーになる
          {}, division_images_dir.c_str(), &num_divisions,
          brightness_correction_model.c_str());

  return {mode,
          code,
          std::move(design_path),
          std::move(matching_result_path),
          std::move(division_image_prefix.stem()),
          std::move(division_images_dir),
          num_divisions};
}

int Preprocessor::run(int& mode, const std::filesystem::path& sem_image_path,
                      const std::filesystem::path& design_path,
                      const std::filesystem::path& matching_result_path,
                      const std::filesystem::path& output_image_path,
                      const char* fill_image_path, const AI_AIL_CRT& ail_crt,
                      const char* division_images_dir, int* num_divisions,
                      const char* brightness_correction_model) const noexcept {
  short brightness_correction_area = 0;
  short brightness_correction_threshold = 0;

  if (brightness_correction_model) {
    mode |= static_cast<int>(PreprocessingMode::BRIGHTNESS_CORRECTION);
    brightness_correction_area = brightness_correction_area_;
    brightness_correction_threshold = brightness_correction_threshold_;
  }

  return ai_preprocess_training_D2AI(
      mode, sem_image_path.c_str(), design_path.c_str(),
      matching_result_path.c_str(), &ail_crt, gauss_kernel, shading_level,
      brightness_correction_model, brightness_correction_area,
      brightness_correction_threshold, output_image_path.c_str(),
      fill_image_path, division_images_dir, num_divisions);
}

} // namespace d2db

namespace d2d {

extern "C" int ai_preprocess_training_D2D(
    int mode,                   // 学習前処理実行ﾓｰﾄﾞ
    const char* file_sem_image, // 前処理対象SEM画像ﾊﾟｽ
    int clip_limit,             // CLAHE用：ｸﾘｯﾌﾟﾘﾐｯﾄ
    int block_size,             // CLAHE用：画像分割数
    int sigma_color,   // Bilateral用：濃淡方向の平滑化度合い
    int sigma_space,   // Bilateral用：y方向の平滑化度合い(最大4)
    double zoom_ratio, // Zoom用：拡大率
    const char* file_output_image // 前処理実行画像出力先ﾊﾟｽ
);

enum class PreprocessingMode {
  BRIGHTNESS_CONTRAST = 0x01,
  BLUR = 0x02,
  ZOOM = 0x04,
};

class PreprocessingResult {
public:
  PreprocessingResult(int mode, int code,
                      std::filesystem::path output_image_path) noexcept
      : mode(mode), code(code),
        output_image_path_(std::move(output_image_path)) {}
  PreprocessingResult(const PreprocessingResult&) = delete;
  PreprocessingResult(PreprocessingResult&&) noexcept = default;

  [[nodiscard]] bool is_success() const noexcept;
  [[nodiscard]] bool is_error() const noexcept;
  [[nodiscard]] const char* error_message() const noexcept;

  [[nodiscard]] const std::filesystem::path& output_image_path() const noexcept;

  const int mode;
  const int code;

private:
  std::filesystem::path output_image_path_;
};

bool PreprocessingResult::is_success() const noexcept { return code == 0; }

bool PreprocessingResult::is_error() const noexcept { return code != 0; }

const char* PreprocessingResult::error_message() const noexcept {
  return code == 0 ? nullptr : "Failed to preprocess for D2D.";
}

const std::filesystem::path&
PreprocessingResult::output_image_path() const noexcept {
  return output_image_path_;
}

class Preprocessor {
public:
  Preprocessor(bool brightness_contrast, bool blur, bool zoom, int clip_limit,
               int block_size, int sigma_color, int sigma_space,
               double zoom_ratio) noexcept
      : mode(mode_bitflags(brightness_contrast, blur, zoom)),
        clip_limit(clip_limit), block_size(block_size),
        sigma_color(sigma_color), sigma_space(sigma_space),
        zoom_ratio(zoom_ratio) {}
  Preprocessor(const Preprocessor&) = delete;

  [[nodiscard]] PreprocessingResult
  run(const std::filesystem::path& sem_image_path,
      std::filesystem::path output_image_path) const noexcept;

private:
  const int mode;
  const int clip_limit;
  const int block_size;
  const int sigma_color;
  const int sigma_space;
  const double zoom_ratio;

  static int mode_bitflags(bool brightness_contrast, bool blur,
                           bool zoom) noexcept {
    int mode = 0;

    if (brightness_contrast) {
      mode |= static_cast<int>(PreprocessingMode::BRIGHTNESS_CONTRAST);
    }

    if (blur) {
      mode |= static_cast<int>(PreprocessingMode::BLUR);
    }

    if (zoom) {
      mode |= static_cast<int>(PreprocessingMode::ZOOM);
    }

    return mode;
  }
};

PreprocessingResult
Preprocessor::run(const std::filesystem::path& sem_image_path,
                  std::filesystem::path output_image_path) const noexcept {
  const int code = ai_preprocess_training_D2D(
      mode, sem_image_path.c_str(), clip_limit, block_size, sigma_color,
      sigma_space, zoom_ratio, output_image_path.c_str());

  return {mode, code, std::move(output_image_path)};
}

} // namespace d2d

NB_MODULE(_ail, m) {
  using namespace nb::literals;

  const nb::module_ d2db_ = m.def_submodule("d2db");

  nb::class_<d2db::AI_AIL_CRT>(d2db_, "CorrectionCoefficient")
      .def(nb::init<double, double, double, int>(), "mag_x"_a = 1.0,
           "mag_y"_a = 1.0, "rotation"_a = 0.0, "matching_area"_a = -1)
      .def_prop_ro("mag_x",
                   [](const d2db::AI_AIL_CRT& crt) { return crt.magx_coeff; })
      .def_prop_ro("mag_y",
                   [](const d2db::AI_AIL_CRT& crt) { return crt.magy_coeff; })
      .def_prop_ro("rotation",
                   [](const d2db::AI_AIL_CRT& crt) { return crt.rot_coeff; })
      .def_prop_ro("matching_area", [](const d2db::AI_AIL_CRT& crt) {
        return crt.matching_area;
      });

  nb::class_<d2db::Preprocessor>(d2db_, "Preprocessor")
      .def(nb::init<bool, int, bool, int, bool, short, short>(),
           "shading_exec"_a, "shading_level"_a, "gauss_exec"_a,
           "gauss_kernel"_a, "dyadic_exec"_a, "crtbrt_area"_a = 0,
           "crtbrt_th"_a = 0)
      .def("run1st", &d2db::Preprocessor::run1st,
           nb::call_guard<nb::gil_scoped_release>(), "sem_image_path"_a,
           "design_path"_a, "matching_result_path"_a, "output_image_path"_a,
           "fill_image_path"_a, "correction_coefficient"_a,
           "division_images_dir"_a = std::nullopt)
      .def("run2nd", &d2db::Preprocessor::run2nd,
           nb::call_guard<nb::gil_scoped_release>(), "sem_image_path"_a,
           "design_path"_a, "matching_result_path"_a,
           "brightness_correction_model"_a, "division_image_prefix"_a,
           "division_images_dir"_a);

  nb::class_<d2db::PreprocessingResult>(d2db_, "PreprocessingResult")
      .def(nb::init<int, int, std::filesystem::path, std::filesystem::path,
                    std::string, std::optional<std::filesystem::path>,
                    std::optional<int>, std::optional<std::filesystem::path>,
                    std::optional<std::filesystem::path>>(),
           "mode"_a, "code"_a, "design_path"_a, "matching_result_path"_a,
           "division_image_prefix"_a = std::string(),
           "division_images_dir"_a = std::nullopt,
           "num_divisions"_a = std::nullopt,
           "output_image_path"_a = std::nullopt,
           "fill_image_path"_a = std::nullopt)
      .def_ro("mode", &d2db::PreprocessingResult::mode)
      .def_ro("code", &d2db::PreprocessingResult::code)
      .def_prop_ro("is_success", &d2db::PreprocessingResult::is_success)
      .def_prop_ro("is_error", &d2db::PreprocessingResult::is_error)
      .def("error_message", &d2db::PreprocessingResult::error_message)
      .def_prop_ro("design_path", &d2db::PreprocessingResult::design_path)
      .def_prop_ro("matching_result_path",
                   &d2db::PreprocessingResult::matching_result_path)
      .def_prop_ro("output_image_path",
                   &d2db::PreprocessingResult::output_image_path)
      .def_prop_ro("fill_image_path",
                   &d2db::PreprocessingResult::fill_image_path)
      .def_prop_ro("division_images_dir",
                   &d2db::PreprocessingResult::division_images_dir)
      .def_ro("num_divisions", &d2db::PreprocessingResult::num_divisions)
      .def("division_images", &d2db::PreprocessingResult::division_images);

  nb::class_<d2db::DivisionImageIterator>(d2db_, "DivisionImageIterator")
      .def("__iter__", [](nb::handle h) { return h; })
      .def("__next__", &d2db::DivisionImageIterator::next);

  const nb::module_ d2d_ = m.def_submodule("d2d");

  nb::class_<d2d::Preprocessor>(d2d_, "Preprocessor")
      .def(nb::init<bool, bool, bool, int, int, int, int, double>(),
           "brightness_contrast"_a, "blur"_a, "zoom"_a, "clip_limit"_a,
           "block_size"_a, "sigma_color"_a, "sigma_space"_a, "zoom_ratio"_a)
      .def("run", &d2d::Preprocessor::run,
           nb::call_guard<nb::gil_scoped_release>(), "sem_image_path"_a,
           "output_image_path"_a);

  nb::class_<d2d::PreprocessingResult>(d2d_, "PreprocessingResult")
      .def(nb::init<int, int, std::filesystem::path>(), "mode"_a, "code"_a,
           "output_image_path"_a)
      .def_ro("mode", &d2d::PreprocessingResult::mode)
      .def_ro("code", &d2d::PreprocessingResult::code)
      .def_prop_ro("is_success", &d2d::PreprocessingResult::is_success)
      .def_prop_ro("is_error", &d2d::PreprocessingResult::is_error)
      .def("error_message", &d2d::PreprocessingResult::error_message)
      .def_prop_ro("output_image_path",
                   &d2d::PreprocessingResult::output_image_path);
}

} // namespace
