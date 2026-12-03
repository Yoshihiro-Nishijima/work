#include "iaip.h"

#include <fstream>
#include <ranges>

#include "errors.h"
#include "utils.h"

namespace {

void parse_ia_scan_params(std::string_view s, mb::iaip::Scan& scan) {
  auto items = std::views::split(s, ',');
  auto it = items.begin();

  if (it == items.end()) {
    return;
  }

  if (++it == items.end()) { // rotation
    return;
  }

  decltype(scan.scan_mode) scan_mode{};

  mb::ltrim({(*it).begin(), (*it).size()})
      .copy(scan_mode.data(), scan_mode.size() - 1);

  if (++it == items.end()) {
    return;
  }

  unsigned char frame;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}), frame)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  double nm_per_pixel;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}),
                           nm_per_pixel)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  double sfov_width_um;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}),
                           sfov_width_um)
          .ec != std::errc{}) {
    return;
  }

  if (++it == items.end()) {
    return;
  }

  double sfov_height_um;

  if (mb::from_string_view(mb::ltrim({(*it).begin(), (*it).size()}),
                           sfov_height_um)
          .ec != std::errc{}) {
    return;
  }

  scan = {scan_mode, frame, nm_per_pixel, sfov_width_um * 1000.0,
          sfov_height_um * 1000.0};
}

} // namespace

namespace mb::iaip {

IAIP parse(std::istream&& input) {
  Scan scan{};

  for (std::string line; std::getline(input, line);) {
    std::string_view view(line);
    auto items = std::views::split(view, ':');
    auto it = items.begin();

    if (it == items.end()) {
      continue;
    }

    const auto key = rtrim({(*it).begin(), (*it).size()});

    view.remove_prefix(std::min((*it).size() + 1, view.size()));

    if (key == "ia_scan_params") {
      parse_ia_scan_params(view, scan);
    }
  }

  return {scan};
}

IAIP load_file(const std::filesystem::path& path) {
  std::ifstream file(path);

  if (file.fail()) {
    throw file_error(path, "cannot open file", errno);
  }

  file.exceptions(std::ifstream::badbit);

  try {
    return parse(std::move(file));
  } catch (const std::exception& e) {
    throw file_error(path, "cannot parse file", e);
  }
}

} // namespace mb::iaip
