import { http } from '@/lib/axios'
import type { ApiResponse } from '@/types/api.types'
import type { DisplayBoardResponse } from '../types/display.types'

export const displayApi = {
  async getScheduleBoard(days = 4): Promise<DisplayBoardResponse> {
    const { data } = await http.get<ApiResponse<DisplayBoardResponse>>('/public/schedule-board', {
      params: { days },
    })
    return data.data
  },
}
