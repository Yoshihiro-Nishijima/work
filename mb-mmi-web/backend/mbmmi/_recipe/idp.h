#pragma once

#include <filesystem>
#include <vector>

namespace mb::idp {

struct Chip {
  short x;
  short y;
};

struct Coord {
  double x_nm;
  double y_nm;
};

struct MSRPoint {
  unsigned int seq_no;
  unsigned short area_no;
  Chip chip;
  Coord coord;
};

class IDP final {
public:
  [[nodiscard]] explicit IDP(std::vector<MSRPoint> msr_points) noexcept
      : msr_points_(std::move(msr_points)) {}
  [[nodiscard]] IDP(IDP&& other) noexcept = default;

  IDP(const IDP& other) = delete;
  IDP& operator=(const IDP& other) = delete;
  IDP& operator=(IDP&& other) noexcept = delete;

  [[nodiscard]] const std::vector<MSRPoint>& msr_points() const noexcept {
    return msr_points_;
  }

  [[nodiscard]] static IDP parse(std::istream&& input);

private:
  std::vector<MSRPoint> msr_points_;
};

[[nodiscard]] IDP load_file(const std::filesystem::path& path);

} // namespace mb::idp
