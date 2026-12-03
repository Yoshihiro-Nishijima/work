#include "idp.h"

#include <fstream>
#include <ranges>

#include "errors.h"
#include "utils.h"

namespace {

void parse_msr_point(std::string_view s,
                     std::vector<mb::idp::MSRPoint>& msr_points) {
  const auto front = std::views::split(s, ':').front();
  s = {s.begin() + front.size() + 1, s.end()};

  if (s.empty()) {
    return;
  }

  unsigned int seq_no;

  if (mb::from_string_view(mb::ltrim({front.begin(), front.size()}), seq_no)
          .ec != std::errc{}) {
    return;
  }

  auto items = std::views::split(s, ',');
  auto it = items.begin();

  mb::idp::Chip chip{};

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), chip.x)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), chip.y)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  mb::idp::Coord coord{};

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), coord.x_nm)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), coord.y_nm)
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

  msr_points.emplace_back(seq_no, area_no, chip, coord);
}

} // namespace

namespace mb::idp {

IDP IDP::parse(std::istream&& input) {
  std::vector<MSRPoint> msr_points;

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

    switch (key.front()) {
    case 'm':
      if (key == "msr_point") {
        parse_msr_point(view, msr_points);
      }
      break;

    case 'n':
      if (key == "no_of_mp") {
        if (std::size_t num_mps;
            from_string_view(ltrim(view), num_mps).ec == std::errc{}) {
          msr_points.reserve(num_mps);
        }
      }
      break;

    default:;
    }
  }

  return IDP{std::move(msr_points)};
}

IDP load_file(const std::filesystem::path& path) {
  std::ifstream file(path);

  if (file.fail()) {
    throw file_error(path, "cannot open file", errno);
  }

  file.exceptions(std::ifstream::badbit);

  try {
    return IDP::parse(std::move(file));
  } catch (const std::exception& e) {
    throw file_error(path, "cannot parse file", e);
  }
}

} // namespace mb::idp
