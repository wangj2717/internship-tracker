import type { JobRecord } from '../types'
import { uid } from '../lib/utils'

const today = new Date()

function daysAgo(n: number): string {
  const d = new Date(today)
  d.setDate(today.getDate() - n)
  return d.toISOString().slice(0, 10)
}

function isoDaysAgo(n: number): string {
  const d = new Date(today)
  d.setDate(today.getDate() - n)
  return d.toISOString()
}

export function getDefaultRecords(): JobRecord[] {
  return [
    {
      id: uid(),
      company: '字节跳动',
      position: '前端开发实习生',
      channel: '牛客网',
      location: '上海',
      salaryRange: '200-250/天',
      jobUrl: 'https://jobs.bytedance.com',
      notes: '一面通过，等二面通知。技术栈 React + TypeScript + Node。',
      status: 'interview',
      interviewAt: new Date(today.getTime() + 3 * 86400000).toISOString(),
      dateApplied: daysAgo(10),
      createdAt: isoDaysAgo(10),
      updatedAt: isoDaysAgo(2),
      timeline: [
        { status: 'applied', at: isoDaysAgo(10) },
        { status: 'online-test', at: isoDaysAgo(6), note: '收到邮件通知笔试链接' },
        { status: 'interview', at: isoDaysAgo(2), note: '一面通过，约二面' },
      ],
    },
    {
      id: uid(),
      company: '腾讯',
      position: '客户端开发实习生',
      channel: '官网校招',
      location: '深圳',
      salaryRange: '18k*14',
      jobUrl: 'https://join.qq.com',
      notes: '做了在线笔试，难度中等偏上。',
      status: 'online-test',
      dateApplied: daysAgo(7),
      createdAt: isoDaysAgo(7),
      updatedAt: isoDaysAgo(5),
      timeline: [
        { status: 'applied', at: isoDaysAgo(7) },
        { status: 'online-test', at: isoDaysAgo(5), note: '收到笔试通知' },
      ],
    },
    {
      id: uid(),
      company: '阿里',
      position: '产品经理实习生',
      channel: 'LinkedIn',
      location: '杭州',
      salaryRange: '150/天',
      jobUrl: 'https://campus.alibaba.com',
      status: 'applied',
      dateApplied: daysAgo(3),
      createdAt: isoDaysAgo(3),
      updatedAt: isoDaysAgo(3),
      timeline: [{ status: 'applied', at: isoDaysAgo(3) }],
    },
    {
      id: uid(),
      company: '美团',
      position: '后端开发实习生',
      channel: 'BOSS直聘',
      location: '北京',
      status: 'rejected',
      notes: '一面挂了，需要加强算法。',
      rejectReason: '算法',
      dateApplied: daysAgo(14),
      createdAt: isoDaysAgo(14),
      updatedAt: isoDaysAgo(11),
      timeline: [
        { status: 'applied', at: isoDaysAgo(14) },
        { status: 'online-test', at: isoDaysAgo(10) },
        { status: 'interview', at: isoDaysAgo(7) },
        { status: 'rejected', at: isoDaysAgo(11), note: 'HR 邮件通知未通过' },
      ],
    },
    {
      id: uid(),
      company: '小红书',
      position: '数据分析师实习生',
      channel: '内部推荐',
      location: '上海',
      salaryRange: 'Offer 19k',
      jobUrl: 'https://job.xiaohongshu.com',
      notes: '终面通过，等 HR 发正式 Offer。',
      status: 'offer',
      dateApplied: daysAgo(20),
      createdAt: isoDaysAgo(20),
      updatedAt: isoDaysAgo(1),
      timeline: [
        { status: 'applied', at: isoDaysAgo(20) },
        { status: 'online-test', at: isoDaysAgo(15) },
        { status: 'interview', at: isoDaysAgo(10) },
        { status: 'offer', at: isoDaysAgo(1), note: '终面通过，HR 口头 Offer' },
      ],
    },
    {
      id: uid(),
      company: '网易',
      position: 'UI/UX 设计师实习生',
      channel: '实习僧',
      location: '广州',
      status: 'applied',
      dateApplied: daysAgo(1),
      createdAt: isoDaysAgo(1),
      updatedAt: isoDaysAgo(1),
      timeline: [{ status: 'applied', at: isoDaysAgo(1) }],
    },
  ]
}
