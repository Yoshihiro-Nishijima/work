#pragma once

#include <filesystem>
#include <vector>

namespace mb::sfov {

struct Offset {
  double x_nm;
  double y_nm;
};

struct MFOVSize {
  double width_nm;
  double height_nm;
};

class Offsets final {
public:
  [[nodiscard]] Offsets(const std::initializer_list<Offset> init) noexcept
      : offsets(init) {}
  [[nodiscard]] Offsets(Offsets&& other) noexcept = default;

  Offsets(const Offsets& other) = delete;
  Offsets& operator=(const Offsets& other) = delete;
  Offsets& operator=(Offsets&& other) noexcept = delete;

  [[nodiscard]] const Offset& operator[](const unsigned short no) const {
    return offsets[no - 1];
  };

  [[nodiscard]] MFOVSize mfov_size(double sfov_width_nm,
                                   double sfov_height_nm) const noexcept;

  static Offsets parse(std::istream&& input);

private:
  [[nodiscard]] explicit Offsets(std::vector<Offset> offsets) noexcept
      : offsets(std::move(offsets)) {}

  std::vector<Offset> offsets;
};

[[nodiscard]] Offsets
load_relative_sfov_coordinates_file(const std::filesystem::path& path);

} // namespace mb::sfov
