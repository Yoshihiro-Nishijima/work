'use strict'

function register (category) {
  const method = 'PUT'
  const headers = {
    Accept: 'text/plain',
    'Content-Type': 'application/json'
  }
  const body = JSON.stringify(
    [...document.querySelectorAll('.selected')].map((element) => [parseInt(element.dataset.index), category])
  )

  fetch(`/api${location.pathname}/categories`, { method, headers, body })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`)
      }

      $('#backup').addClass('updated')
    })
    .catch(console.error)
}

function backup () {
  $('#body-mask').addClass('mask').children('.loading-text').text('Saving...')

  fetch(`/api${location.pathname}/backup`, { method: 'POST' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`)
      }

      $('#backup').removeClass('updated')
    })
    .catch(error => {
      openErrorDialog(error.message)
    })
    .finally(() => $('#body-mask').removeClass('mask').children('.loading-text'))
}

function run () {
  $('#body-mask').addClass('mask').children('.loading-text').text('Training...')

  fetch(`/api${location.pathname}/run`, { method: 'POST' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`)
      }

      // ADC結果をメニューに反映するためリロードする
      location.reload()
    })
    .catch(error => {
      openErrorDialog(error.message)
    })
    .finally(() => $('#body-mask').removeClass('mask').children('.loading-text'))
}


function openSaveDialog () {
  document.getElementById('saveDialog').showModal();
}


function closeSaveDialog () {
  document.getElementById("saveDialog").close()
}

function saveOk () {
  if (!document.getElementById('saveForm').checkValidity()) {
    document.getElementById('inputErrorMessage').innerHTML =
      '1-40 characters, using only letters, numbers, -, and _.'
    return
  }

  document.getElementById('inputErrorMessage').innerHTML = ''
  closeSaveDialog()
  save()
}

function save () {
  $('#body-mask').addClass('mask').children('.loading-text').text('Saving...')

  const headers = {
    'Content-Type': 'application/json'
  }

  const name = document.getElementById('saveInput').value
  const body = JSON.stringify({name})

  fetch(`/api${location.pathname}/save`, { method: 'POST', headers, body })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`)
      }

      $('#save').removeClass('updated')
    })
    .catch(error => {
      openErrorDialog(error.message)
    })
    .finally(() => $('#body-mask').removeClass('mask').children('.loading-text'))
}

function openErrorDialog (message="Accept Error.") {
  document.getElementById('dialogErrorMessage').innerHTML = message
  document.getElementById('errorDialog').showModal();
}

function closeErrorDialog () {
  document.getElementById("errorDialog").close()
}

$(function () {
  let lastSelectedIndex = -1

  $('.thumb').on('click', function (event) {
    if (event.shiftKey && lastSelectedIndex >= 0) {
      const currentIndex = $(this).index()
      let startIndex
      let endIndex

      if (lastSelectedIndex < currentIndex) {
        startIndex = lastSelectedIndex
        endIndex = currentIndex
      } else {
        startIndex = currentIndex
        endIndex = lastSelectedIndex
      }

      $('.selected').removeClass('selected')
      $('.thumb').slice(startIndex, endIndex + 1).addClass('selected')
    } else {
      if (!event.ctrlKey) {
        $('.selected').removeClass('selected')
      }
      $(this).toggleClass('selected')

      lastSelectedIndex = $(this).index()
    }
  })

  $('input[name="disp_mode"]').on('change', function () {
    const tests = $('.img_tst')
    const refs = $('.img_ref')

    switch ($(this).val()) {
      case '0':
        tests.show()
        refs.show()
        break
      case '1':
        tests.show()
        refs.hide()
        break
      case '2':
        refs.show()
        tests.hide()
        break
      default:
        console.log($(this).val())
    }
  })

  document.onkeydown = function (event) {
    if ((document.getElementById("saveDialog").open) ||
       (document.getElementById("errorDialog").open)) return

    const key = event.key

    if (key === 'Delete' || key === 'Backspace') {
      $('.selected').attr('data-category', 0)
      register(0)
    } else {
      const intKey = parseInt(key)

      if (!isNaN(intKey) && intKey >= 0 && intKey <= 9) {
        const category = intKey === 0 ? 10 : intKey

        $('.selected').attr('data-category', category)
        register(category)
      }
    }
  }

  $('input[name="disp_mode"]:checked').trigger('change')
})
