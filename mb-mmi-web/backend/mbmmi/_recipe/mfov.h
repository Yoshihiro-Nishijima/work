#pragma once

#include <filesystem>
#include <map>
#include <vector>

namespace mb::mfov {

struct Point {
  double x_nm;
  double y_nm;
};

struct Area {
  unsigned int seq_no;
  unsigned short area_no;
  Point lower_left;
  Point upper_right;
};

class Location final {
public:
  [[nodiscard]] explicit Location(
      std::map<unsigned short, std::vector<Area>> areas) noexcept
      : areas_(std::move(areas)) {}
  [[nodiscard]] Location(Location&& other) noexcept = default;

  Location(const Location& other) = delete;
  Location& operator=(const Location& other) = delete;
  Location& operator=(Location&& other) noexcept = delete;

  [[nodiscard]] const std::map<unsigned short, std::vector<Area>>&
  areas() const noexcept {
    return areas_;
  }

  [[nodiscard]] static Location parse(std::istream&& input);

private:
  std::map<unsigned short, std::vector<Area>> areas_;
};

[[nodiscard]] Location
load_mfov_location_file(const std::filesystem::path& path);

} // namespace mb::mfov
