#include "mfov.h"

#include <fstream>
#include <ranges>

#include "errors.h"
#include "utils.h"

namespace {

void parse_ia_coordinate(
    std::string_view s,
    std::map<unsigned short, std::vector<mb::mfov::Area>>& areas) {
  auto items = std::views::split(s, ',');
  auto it = items.begin();

  if (it == items.end()) {
    return;
  }

  unsigned int seq_no;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), seq_no)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  unsigned short area_no;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), area_no)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  mb::mfov::Point lower_left{};

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}),
                           lower_left.x_nm)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}),
                           lower_left.y_nm)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  mb::mfov::Point upper_right{};

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}),
                           upper_right.x_nm)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}),
                           upper_right.y_nm)
          .ec != std::errc{}) {
    return;
  }

  areas[area_no].emplace_back(seq_no, area_no, lower_left, upper_right);
}

} // namespace

namespace mb::mfov {

Location Location::parse(std::istream&& input) {
  std::map<unsigned short, std::vector<Area>> areas;

  for (std::string line; std::getline(input, line);) {
    std::string_view view(line);
    auto items = std::views::split(view, ':');
    auto it = items.begin();

    if (it == items.end()) {
      continue;
    }

    const auto key = rtrim({(*it).begin(), (*it).size()});

    view.remove_prefix(std::min((*it).size() + 1, view.size()));

    if (key == "ia_coodinate") {
      parse_ia_coordinate(view, areas);
    }
  }

  return Location{std::move(areas)};
}

Location load_mfov_location_file(const std::filesystem::path& path) {
  std::ifstream file(path);

  if (file.fail()) {
    throw file_error(path, "cannot open file", errno);
  }

  file.exceptions(std::ifstream::badbit);

  try {
    return Location::parse(std::move(file));
  } catch (const std::exception& e) {
    throw file_error(path, "cannot parse file", e);
  }
}

} // namespace mb::mfov
