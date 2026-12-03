#pragma once

#include <array>
#include <filesystem>

namespace mb::iaip {

struct Scan {
  std::array<char, 8> scan_mode;
  unsigned char frame;
  double nm_per_pixel;
  double sfov_width_nm;
  double sfov_height_nm;
};

struct IAIP {
  const Scan scan;
};

[[nodiscard]] IAIP parse(std::istream&& input);
[[nodiscard]] IAIP load_file(const std::filesystem::path& path);

} // namespace mb::iaip
