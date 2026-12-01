#include "idw.h"

#include <fstream>
#include <ranges>

#include "errors.h"
#include "utils.h"

namespace {

template <typename T>
void parse_value(const std::string_view s, T& value) noexcept {
  T v;

  if (mb::from_string_view(mb::ltrim(s), v).ec == std::errc{}) {
    value = v;
  }
}

template <typename T> void parse_xy(std::string_view s, T& x, T& y) {
  auto items = std::views::split(s, ',');
  auto it = items.begin();
  T x_;
  T y_;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), x_).ec !=
      std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  if (mb::from_string_view({(*it).begin(), (*it).size()}, y_).ec !=
      std::errc{}) {
    return;
  }

  x = x_;
  y = y_;
}

void parse_chip_existences(std::string_view s,
                           std::vector<std::string>& chip_existences) {
  auto items = std::views::split(s, ':');
  auto it = items.begin();
  std::size_t y;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), y).ec !=
      std::errc{}) {
    return;
  }

  if (y >= chip_existences.size()) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  const auto front =
      std::views::split(mb::ltrim({(*it).begin(), (*it).size()}), ' ').front();

  chip_existences[y] = std::string_view{front.begin(), front.size()};
}

} // namespace

namespace mb::idw {

IDW IDW::parse(std::istream&& input) {
  unsigned int wafer_size_nm = 300000000;
  ChipArray chip_array{};
  ChipPitch chip_pitch{};
  MapOffset map_offset{};
  MapOrigin map_origin{};
  std::vector<std::string> chip_existences;

  for (std::string line; std::getline(input, line);) {
    std::string_view view(line);
    auto items = std::views::split(view, ':');
    auto it = items.begin();

    if (it == items.end()) {
      continue;
    }

    const auto key = rtrim({(*it).begin(), (*it).size()});

    if (key.empty()) {
      continue;
    }

    view.remove_prefix(std::min((*it).size() + 1, view.size()));

    if (++it == items.end()) {
      continue;
    }

    switch (key.front()) {
    case 'c':
      if (key == "chip_exist") {
        parse_chip_existences(view, chip_existences);
      } else if (key == "chip_array") {
        parse_xy(view, chip_array.x, chip_array.y);
        chip_existences.resize(chip_array.y);
      } else if (key == "chip_pitch") {
        parse_xy(view, chip_pitch.x_nm, chip_pitch.y_nm);
      }
      break;

    case 'm':
      if (key == "map_offset") {
        parse_xy(view, map_offset.x_nm, map_offset.y_nm);
      } else if (key == "map_origin") {
        parse_xy(view, map_origin.x, map_origin.y);
      }
      break;

    case 'w':
      if (key == "wafer_size") {
        parse_value(view, wafer_size_nm);
      }
      break;

    default:;
    }
  }

  for (auto& row : chip_existences) {
    if (row.size() < chip_array.x) {
      row.resize(chip_array.x, '0');
    }
  }

  return {wafer_size_nm, chip_array, chip_pitch,
          map_offset,    map_origin, std::move(chip_existences)};
}

IDW load_file(const std::filesystem::path& path) {
  std::ifstream file(path);

  if (file.fail()) {
    throw file_error(path, "cannot open file", errno);
  }

  file.exceptions(std::ifstream::badbit);

  try {
    return IDW::parse(std::move(file));
  } catch (const std::exception& e) {
    throw file_error(path, "cannot parse file", e);
  }
}

} // namespace mb::idw
